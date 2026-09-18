import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAuthenticatedUser } from '@/lib/security/auth';
import { checkRateLimit, RATE_LIMIT_TIERS } from '@/lib/security/rateLimit';
import { safeErrorResponse } from '@/lib/security/errors';
import { isUUID, sanitizeString } from '@/lib/security/validation';

export const dynamic = 'force-dynamic';

// GET inspection orders assigned to an inspector (Authenticated Inspector or Admin only)
export async function GET(request: NextRequest) {
  // 1. Rate Limiting
  const rateLimitError = checkRateLimit(request, 'inspector_dispatches', RATE_LIMIT_TIERS.REPORTS);
  if (rateLimitError) return rateLimitError;

  // 2. Authentication Check
  const authUser = await getAuthenticatedUser();
  if (!authUser) {
    return NextResponse.json(
      { success: false, error: 'Authentication required to view assigned field dispatches.' },
      { status: 401 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const requestedInspectorId = searchParams.get('inspectorId');
    const requestedTechId = searchParams.get('techId');

    // 3. IDOR / Broken Access Control Prevention:
    // If not Admin, targetUuid MUST be the authenticated user's ID
    let targetUuid: string = authUser.id;

    if (authUser.role === 'ADMIN') {
      if (requestedInspectorId && isUUID(requestedInspectorId)) {
        targetUuid = requestedInspectorId;
      } else if (requestedTechId && isUUID(requestedTechId)) {
        targetUuid = requestedTechId;
      } else if (requestedTechId || requestedInspectorId) {
        const supabase = createAdminClient();
        const searchCode = sanitizeString(requestedTechId || requestedInspectorId, 50);

        const { data: reg } = await supabase
          .from('inspector_registrations')
          .select('user_id')
          .eq('assigned_inspector_id', searchCode)
          .maybeSingle();

        if (reg?.user_id && isUUID(reg.user_id)) {
          targetUuid = reg.user_id;
        } else {
          const { data: detail } = await supabase
            .from('inspector_details')
            .select('profile_id')
            .eq('inspector_id', searchCode)
            .maybeSingle();
          if (detail?.profile_id && isUUID(detail.profile_id)) {
            targetUuid = detail.profile_id;
          }
        }
      }
    } else {
      // For non-admin (INSPECTOR), target is strictly their own user.id
      targetUuid = authUser.id;
    }

    const supabase = createAdminClient();

    // Fetch inspector profile to identify their operating city
    const { data: profile } = await supabase
      .from('profiles')
      .select('city')
      .eq('id', targetUuid)
      .maybeSingle();

    const inspectorCity = profile?.city || '';

    // 1. Query orders assigned directly to this inspector
    const { data: assignedData, error: assignedError } = await supabase
      .from('inspection_orders')
      .select('*')
      .eq('inspector_id', targetUuid)
      .order('created_at', { ascending: false })
      .limit(50);

    if (assignedError) {
      return safeErrorResponse(assignedError, 'Failed to retrieve assigned dispatches.', {
        status: 500,
        logPrefix: 'API/inspector/dispatches',
      });
    }

    // 2. Query available unclaimed jobs in the local city pool (inspector_id IS NULL, status = 'BOOKED')
    let openJobsQuery = supabase
      .from('inspection_orders')
      .select('*')
      .is('inspector_id', null)
      .eq('status', 'BOOKED')
      .order('created_at', { ascending: false })
      .limit(30);

    if (inspectorCity) {
      openJobsQuery = openJobsQuery.ilike('city', `%${inspectorCity}%`);
    }

    const { data: openData } = await openJobsQuery;

    return NextResponse.json({
      success: true,
      dispatches: assignedData || [],
      availableJobs: openData || [],
      inspectorCity,
    });
  } catch (err) {
    return safeErrorResponse(err, 'Server error loading dispatches.', {
      status: 500,
      logPrefix: 'API/inspector/dispatches',
    });
  }
}
