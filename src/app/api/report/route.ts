import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

// GET: Retrieve vehicle order and attached forensic dossier
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (!id) {
    return NextResponse.json({ error: 'Order ID is required' }, { status: 400 });
  }

  try {
    const supabase = createAdminClient();

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    let query = supabase.from('inspection_orders').select('*, report_dossiers(*)');
    if (isUuid) {
      query = query.eq('id', id);
    } else {
      query = query.eq('order_no', id);
    }

    const { data: order, error } = await query.maybeSingle();

    if (error) {
      console.error('[API/report] Supabase error:', error);
      // Fallback query without relation
      let fallbackQuery = supabase.from('inspection_orders').select('*');
      if (isUuid) {
        fallbackQuery = fallbackQuery.eq('id', id);
      } else {
        fallbackQuery = fallbackQuery.eq('order_no', id);
      }
      const { data: fallback, error: fallbackError } = await fallbackQuery.maybeSingle();

      if (fallbackError || !fallback) {
        return NextResponse.json({ error: 'Dossier not found' }, { status: 404 });
      }
      return NextResponse.json({ order: fallback });
    }

    if (!order) {
      return NextResponse.json({ error: 'Dossier not found' }, { status: 404 });
    }

    // Resolve inspector profile details if assigned
    if (order.inspector_id) {
      const { data: prof } = await supabase
        .from('profiles')
        .select('name, phone, city')
        .eq('id', order.inspector_id)
        .maybeSingle();
      if (prof) {
        order.inspector_name = prof.name;
        order.inspector_city = prof.city;
        order.inspector_phone = prof.phone;
      }
    }

    return NextResponse.json({ order });
  } catch (err: any) {
    console.error('[API/report] Unexpected error:', err);
    return NextResponse.json({ error: err?.message || 'Server error' }, { status: 500 });
  }
}

// POST: Save and publish completed inspection dossier
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      orderId,
      healthScore,
      grade,
      paintMicrometer,
      obdFaultLogs,
      checklist,
      photos,
      inspectorNotes,
      fairPrice,
      askingPrice,
    } = body;

    if (!orderId) {
      return NextResponse.json(
        { success: false, error: 'Order ID is required to publish dossier.' },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // 1. Resolve order UUID
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId);
    let orderLookup = supabase.from('inspection_orders').select('id, order_no, vehicle_name');
    if (isUuid) {
      orderLookup = orderLookup.eq('id', orderId);
    } else {
      orderLookup = orderLookup.eq('order_no', orderId);
    }

    const { data: targetOrder, error: orderErr } = await orderLookup.maybeSingle();
    if (orderErr || !targetOrder) {
      return NextResponse.json(
        { success: false, error: 'Target inspection order not found.' },
        { status: 404 }
      );
    }

    const realOrderId = targetOrder.id;

    // Fetch existing dossier to preserve service_meta if not provided
    const { data: existingDossier } = await supabase
      .from('report_dossiers')
      .select('obd_fault_logs')
      .eq('order_id', realOrderId)
      .maybeSingle();

    const existingMeta = existingDossier?.obd_fault_logs?.service_meta || {};
    const mergedMeta = {
      ...existingMeta,
      ...(typeof body.serviceMeta === 'object' ? body.serviceMeta : {}),
    };

    // 2. Package OBD fault logs with uploaded photos, checklist & service metadata
    const packagedObdLogs = {
      ...(typeof obdFaultLogs === 'object' ? obdFaultLogs : {}),
      service_meta: mergedMeta,
      photos: Array.isArray(photos) ? photos : [],
      checklist: checklist || {},
    };

    // 3. Upsert into report_dossiers
    const dossierPayload: any = {
      order_id: realOrderId,
      health_score: Number(healthScore) || 88,
      grade: grade || 'Grade A',
      paint_micrometer: paintMicrometer || {},
      obd_fault_logs: packagedObdLogs,
      inspector_notes: inspectorNotes || '210-point field forensic inspection completed.',
    };

    const { data: dossier, error: dossierError } = await supabase
      .from('report_dossiers')
      .upsert(dossierPayload, { onConflict: 'order_id' })
      .select('*')
      .single();

    if (dossierError) {
      console.error('[API/report] Error upserting dossier:', dossierError);
      return NextResponse.json(
        { success: false, error: dossierError.message },
        { status: 500 }
      );
    }

    // 4. Update inspection_orders status to COMPLETED & health_score
    const orderUpdates: any = {
      status: 'COMPLETED',
      health_score: Number(healthScore) || 88,
      updated_at: new Date().toISOString(),
    };
    if (fairPrice) orderUpdates.fair_price = fairPrice;
    if (askingPrice) orderUpdates.asking_price = askingPrice;

    await supabase
      .from('inspection_orders')
      .update(orderUpdates)
      .eq('id', realOrderId);

    return NextResponse.json({
      success: true,
      message: `Forensic dossier for ${targetOrder.vehicle_name} published successfully.`,
      dossierId: dossier?.id,
      orderId: realOrderId,
      orderNo: targetOrder.order_no,
    });
  } catch (err: any) {
    console.error('[API/report] Unexpected error publishing dossier:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Server error publishing dossier.' },
      { status: 500 }
    );
  }
}
