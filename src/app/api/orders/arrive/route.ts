import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { orderId, arrivalNote, techCoordinates } = body;

    if (!orderId) {
      return NextResponse.json(
        { success: false, error: 'Order ID is required to record technician arrival.' },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // 1. Resolve target order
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
    const arrivalTime = new Date().toISOString();

    // 2. Update order status to IN_PROGRESS if currently BOOKED
    if (order.status === 'BOOKED') {
      await supabase
        .from('inspection_orders')
        .update({
          status: 'IN_PROGRESS',
          updated_at: arrivalTime,
        })
        .eq('id', realOrderId);
    }

    // 3. Update report_dossiers service_meta
    const rawDossier = order.report_dossiers;
    const existingDossier = Array.isArray(rawDossier) ? rawDossier[0] : rawDossier;

    const existingObdLogs = existingDossier?.obd_fault_logs || {};
    const existingMeta = existingObdLogs.service_meta || {};

    const updatedServiceMeta = {
      ...existingMeta,
      arrived_at: arrivalTime,
      arrival_note: arrivalNote || 'Technician checked in on-site at dealer/car location.',
      tech_coordinates: techCoordinates || null,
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
        inspector_notes: existingDossier?.inspector_notes || 'Specialist arrived on-site. Field audit started.',
      }, { onConflict: 'order_id' });

    return NextResponse.json({
      success: true,
      message: `Technician arrival confirmed on-site for ${order.vehicle_name} (${order.order_no}).`,
      arrivedAt: arrivalTime,
      orderStatus: 'IN_PROGRESS',
      orderNo: order.order_no,
    });
  } catch (err: any) {
    console.error('[API/orders/arrive] Error recording arrival:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Server error recording arrival.' },
      { status: 500 }
    );
  }
}
