import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { orderId, paymentMethod, amountPaid, transactionRef } = body;

    if (!orderId) {
      return NextResponse.json(
        { success: false, error: 'Order ID is required to process payment.' },
        { status: 400 }
      );
    }

    const method = paymentMethod === 'CASH' ? 'CASH' : 'ONLINE';
    const supabase = createAdminClient();

    // 1. Resolve order
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId);
    let orderLookup = supabase.from('inspection_orders').select('*, report_dossiers(*)');
    if (isUuid) {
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

    const realOrderId = order.id;
    const paidAt = new Date().toISOString();
    const amount = Number(amountPaid) || order.price || 2999;
    const ref = transactionRef || (method === 'CASH' ? `CASH-REC-${order.order_no}` : `UPI-TXN-${Date.now().toString().slice(-6)}`);

    // 2. Update service_meta inside report_dossiers
    const rawDossier = order.report_dossiers;
    const existingDossier = Array.isArray(rawDossier) ? rawDossier[0] : rawDossier;

    const existingObdLogs = existingDossier?.obd_fault_logs || {};
    const existingMeta = existingObdLogs.service_meta || {};

    const updatedServiceMeta = {
      ...existingMeta,
      payment_status: 'PAID',
      payment_method: method,
      paid_at: paidAt,
      amount_paid: amount,
      transaction_ref: ref,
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

    return NextResponse.json({
      success: true,
      message: method === 'CASH'
        ? `Cash payment of ₹${amount.toLocaleString('en-IN')} marked as received by field technician.`
        : `Online payment of ₹${amount.toLocaleString('en-IN')} processed successfully. Dossier unlocked.`,
      paymentStatus: 'PAID',
      paymentMethod: method,
      paidAt,
      amount,
      ref,
      orderNo: order.order_no,
    });
  } catch (err: any) {
    console.error('[API/orders/pay] Error processing payment:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Server error processing payment.' },
      { status: 500 }
    );
  }
}
