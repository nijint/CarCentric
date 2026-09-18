import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAuth } from '@/lib/security/auth';
import { checkRateLimit, RATE_LIMIT_TIERS, getClientIP } from '@/lib/security/rateLimit';
import { verifyRequestOrigin } from '@/lib/security/csrfCors';
import { safeErrorResponse } from '@/lib/security/errors';
import { logAuditEvent } from '@/lib/security/audit';
import { isUUID } from '@/lib/security/validation';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  // 1. Rate Limiting
  const rateLimitError = checkRateLimit(request, 'order_delete', RATE_LIMIT_TIERS.ADMIN);
  if (rateLimitError) return rateLimitError;

  // 2. CSRF Origin Verification
  if (!verifyRequestOrigin(request)) {
    return NextResponse.json({ success: false, error: 'Cross-site request blocked.' }, { status: 403 });
  }

  // 3. Strict Admin Authorization Check (Prevents Unauthorized Order Deletion)
  const authCheck = await requireAuth(request, ['ADMIN']);
  if (!authCheck.authenticated || !authCheck.user) {
    return authCheck.response!;
  }

  try {
    const body = await request.json().catch(() => ({}));
    const { orderId } = body;

    if (!orderId || typeof orderId !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Order ID is required to delete order.' },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    const isTargetUuid = isUUID(orderId);
    let orderLookup = supabase.from('inspection_orders').select('id, order_no, vehicle_name');
    if (isTargetUuid) {
      orderLookup = orderLookup.eq('id', orderId);
    } else {
      orderLookup = orderLookup.eq('order_no', orderId);
    }

    const { data: order, error: orderErr } = await orderLookup.maybeSingle();
    if (orderErr || !order) {
      return NextResponse.json(
        { success: false, error: 'Target inspection order not found.' },
        { status: 404 }
      );
    }

    // 4. Delete associated report dossiers
    await supabase.from('report_dossiers').delete().eq('order_id', order.id);

    // 5. Delete the order record from inspection_orders table
    const { error: deleteErr } = await supabase.from('inspection_orders').delete().eq('id', order.id);

    if (deleteErr) {
      return safeErrorResponse(deleteErr, 'Failed to delete order from database.', {
        status: 500,
        logPrefix: 'API/orders/delete',
      });
    }

    // 6. Log Security Audit Event
    await logAuditEvent({
      eventType: 'ORDER_DELETED',
      userId: authCheck.user.id,
      userRole: authCheck.user.role,
      resourceType: 'inspection_orders',
      resourceId: order.id,
      ipAddress: getClientIP(request),
      details: { orderNo: order.order_no, vehicleName: order.vehicle_name },
    });

    return NextResponse.json({
      success: true,
      message: `Order ${order.order_no} (${order.vehicle_name}) has been permanently deleted from database.`,
    });
  } catch (err) {
    return safeErrorResponse(err, 'Failed to delete order.', {
      status: 500,
      logPrefix: 'API/orders/delete',
    });
  }
}
