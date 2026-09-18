import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAuth } from '@/lib/security/auth';
import { checkRateLimit, RATE_LIMIT_TIERS } from '@/lib/security/rateLimit';
import { safeErrorResponse } from '@/lib/security/errors';

export const dynamic = 'force-dynamic';

// GET all registered user profiles for Admin Command Center (Strictly Admin only)
export async function GET(request: NextRequest) {
  // 1. Rate Limiting
  const rateLimitError = checkRateLimit(request, 'admin_users_get', RATE_LIMIT_TIERS.ADMIN);
  if (rateLimitError) return rateLimitError;

  // 2. Strict Server-Side Admin RBAC Check
  const authCheck = await requireAuth(request, ['ADMIN']);
  if (!authCheck.authenticated) {
    return authCheck.response!;
  }

  try {
    const { searchParams } = new URL(request.url);
    // 3. Anti-Scraping / Denial of Service Pagination Limit
    const limit = Math.min(Math.max(parseInt(searchParams.get('limit') || '100', 10), 1), 100);

    const supabase = createAdminClient();

    const { data: profiles, error } = await supabase
      .from('profiles')
      .select('id, name, phone, email, role, city, created_at, updated_at')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      return safeErrorResponse(error, 'Failed to retrieve user profiles.', {
        status: 500,
        logPrefix: 'API/admin/users',
      });
    }

    return NextResponse.json({
      success: true,
      profiles: profiles || [],
    });
  } catch (err) {
    return safeErrorResponse(err, 'Server error loading profiles.', {
      status: 500,
      logPrefix: 'API/admin/users',
    });
  }
}
