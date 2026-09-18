import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAuthenticatedUser } from '@/lib/security/auth';
import { checkRateLimit, RATE_LIMIT_TIERS } from '@/lib/security/rateLimit';
import { verifyRequestOrigin } from '@/lib/security/csrfCors';
import { safeErrorResponse } from '@/lib/security/errors';
import { isUUID } from '@/lib/security/validation';
import { logAuditEvent } from '@/lib/security/audit';

export const dynamic = 'force-dynamic';

// POST: Inspector claims an available order from the city pool
export async function POST(request: NextRequest) {
  // 1. Rate Limiting
  const rateLimitError = checkRateLimit(request, 'inspector_claim', RATE_LIMIT_TIERS.ORDERS);
  if (rateLimitError) return rateLimitError;

  // 2. CSRF Origin Check
  if (!verifyRequestOrigin(request)) {
    return NextResponse.json({ success: false, error: 'Cross-site request blocked.' }, { status: 403 });
  }

  // 3. Authentication & RBAC Check
  const authUser = await getAuthenticatedUser();
  if (!authUser || (authUser.role !== 'INSPECTOR' && authUser.role !== 'ADMIN')) {
    return NextResponse.json(
      { success: false, error: 'Only certified field inspectors can claim orders from the dispatch pool.' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const { orderId } = body;

    if (!orderId || !isUUID(orderId)) {
      return NextResponse.json({ success: false, error: 'Valid order ID is required.' }, { status: 400 });
    }

    const supabase = createAdminClient();

    // 4. Concurrency Guard: Check if inspector is already conducting an active inspection
    const { data: ongoingJobs } = await supabase
      .from('inspection_orders')
      .select('id, order_no, vehicle_name')
      .eq('inspector_id', authUser.id)
      .eq('status', 'IN_PROGRESS');

    if (ongoingJobs && ongoingJobs.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `You are currently conducting inspection ${ongoingJobs[0].order_no} (${ongoingJobs[0].vehicle_name}). You must complete your current physical audit before accepting a new dispatch.`,
        },
        { status: 400 }
      );
    }

    // 5. Atomic Claim: Update order only if still unassigned (race-condition safe)
    const { data: updatedOrder, error: claimError } = await supabase
      .from('inspection_orders')
      .update({
        inspector_id: authUser.id,
        updated_at: new Date().toISOString(),
      })
      .eq('id', orderId)
      .is('inspector_id', null)
      .eq('status', 'BOOKED')
      .select('*')
      .maybeSingle();

    if (claimError) {
      return safeErrorResponse(claimError, 'Failed to claim inspection order.', {
        status: 500,
        logPrefix: 'API/inspector/claim',
      });
    }

    if (!updatedOrder) {
      return NextResponse.json(
        {
          success: false,
          error: 'This inspection has already been claimed by another specialist or is no longer available in the pool.',
        },
        { status: 409 }
      );
    }

    // 6. Security Audit Logging
    await logAuditEvent({
      eventType: 'INSPECTION_CLAIMED',
      userId: authUser.id,
      userRole: authUser.role,
      resourceType: 'ORDER',
      resourceId: orderId,
      details: {
        orderId,
        orderNo: updatedOrder.order_no,
        vehicleName: updatedOrder.vehicle_name,
        city: updatedOrder.city,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Inspection order ${updatedOrder.order_no} successfully claimed and assigned to your workspace.`,
      order: updatedOrder,
    });
  } catch (err) {
    return safeErrorResponse(err, 'Server error claiming inspection order.', {
      status: 500,
      logPrefix: 'API/inspector/claim',
    });
  }
}
