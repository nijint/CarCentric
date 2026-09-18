import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAuthenticatedUser } from '@/lib/security/auth';
import { checkRateLimit, RATE_LIMIT_TIERS, getClientIP } from '@/lib/security/rateLimit';
import { verifyRequestOrigin } from '@/lib/security/csrfCors';
import { safeErrorResponse } from '@/lib/security/errors';
import { logAuditEvent } from '@/lib/security/audit';
import { sanitizeString, isUUID } from '@/lib/security/validation';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  // 1. Rate Limiting
  const rateLimitError = checkRateLimit(request, 'order_pay', RATE_LIMIT_TIERS.ORDERS);
  if (rateLimitError) return rateLimitError;

  // 2. CSRF Origin Verification
  if (!verifyRequestOrigin(request)) {
    return NextResponse.json({ success: false, error: 'Cross-site request blocked.' }, { status: 403 });
  }

  // 3. Zero-Trust Authentication Check
  const authUser = await getAuthenticatedUser();
  if (!authUser) {
    return NextResponse.json(
      { success: false, error: 'Authentication required to process inspection payment.' },
      { status: 401 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const { orderId, paymentMethod, amountPaid, transactionRef } = body;

    if (!orderId || typeof orderId !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Order ID is required to process payment.' },
        { status: 400 }
      );
    }

    const method = paymentMethod === 'CASH' ? 'CASH' : 'ONLINE';
    const supabase = createAdminClient();

    // 4. Resolve target order
    const isTargetUuid = isUUID(orderId);
    let orderLookup = supabase.from('inspection_orders').select('*, report_dossiers(*)');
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

    // 5. Payment Manipulation Prevention:
    // Only assigned inspector or admin can record CASH collection on-site.
    // For ONLINE payments, user must be the order client or an admin.
    if (method === 'CASH') {
      if (authUser.role !== 'ADMIN' && order.inspector_id !== authUser.id) {
        return NextResponse.json(
          { success: false, error: 'Access denied. Only the assigned field specialist or an administrator can record cash collection.' },
          { status: 403 }
        );
      }
    } else {
      if (authUser.role !== 'ADMIN' && order.client_id !== authUser.id) {
        return NextResponse.json(
          { success: false, error: 'Access denied. You cannot authorize payment on this order.' },
          { status: 403 }
        );
      }
    }

    const realOrderId = order.id;
    const paidAt = new Date().toISOString();
    const cleanAmount = typeof amountPaid === 'number' && amountPaid > 0 ? Math.round(amountPaid) : (order.price || 2999);
    const cleanRef = sanitizeString(
      transactionRef || (method === 'CASH' ? `CASH-REC-${order.order_no}` : `UPI-TXN-${Date.now().toString().slice(-6)}`),
      60
    );

    // 6. Update service_meta inside report_dossiers
    const rawDossier = order.report_dossiers;
    const existingDossier = Array.isArray(rawDossier) ? rawDossier[0] : rawDossier;

    const existingObdLogs = existingDossier?.obd_fault_logs || {};
    const existingMeta = existingObdLogs.service_meta || {};

    const updatedServiceMeta = {
      ...existingMeta,
      payment_status: 'PAID',
      payment_method: method,
      paid_at: paidAt,
      amount_paid: cleanAmount,
      transaction_ref: cleanRef,
    };

    const updatedObdLogs = {
      ...existingObdLogs,
      service_meta: updatedServiceMeta,
    };

    await supabase
      .from('report_dossiers')
      .upsert({
        order_id: realOrderId,
        health_score: existingDossier?.health_score || 88,
        grade: existingDossier?.grade || 'Grade A',
        paint_micrometer: existingDossier?.paint_micrometer || {},
        obd_fault_logs: updatedObdLogs,
        inspector_notes: existingDossier?.inspector_notes || 'Inspection payment cleared. Certified dossier authorized for release.',
      }, { onConflict: 'order_id' });

    // 7. Log Audit Event
    await logAuditEvent({
      eventType: 'ORDER_PAID',
      userId: authUser.id,
      userRole: authUser.role,
      resourceType: 'inspection_orders',
      resourceId: realOrderId,
      ipAddress: getClientIP(request),
      details: { orderNo: order.order_no, amount: cleanAmount, method, transactionRef: cleanRef },
    });

    return NextResponse.json({
      success: true,
      message: method === 'CASH'
        ? `Cash payment of ₹${cleanAmount.toLocaleString('en-IN')} marked as received by field specialist.`
        : `Online payment of ₹${cleanAmount.toLocaleString('en-IN')} processed successfully. Dossier unlocked.`,
      paymentStatus: 'PAID',
      paymentMethod: method,
      paidAt,
      amount: cleanAmount,
      ref: cleanRef,
      orderNo: order.order_no,
    });
  } catch (err) {
    return safeErrorResponse(err, 'Server error processing payment.', {
      status: 500,
      logPrefix: 'API/orders/pay',
    });
  }
}
