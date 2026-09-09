import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { orderId } = body;

    if (!orderId) {
      return NextResponse.json(
        { success: false, error: 'Order ID is required to delete order.' },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId);
    let orderLookup = supabase.from('inspection_orders').select('id, order_no, vehicle_name');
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

    // 1. Delete associated report dossiers
    await supabase.from('report_dossiers').delete().eq('order_id', order.id);

    // 2. Delete the order record from inspection_orders table
    const { error: deleteErr } = await supabase.from('inspection_orders').delete().eq('id', order.id);

    if (deleteErr) {
      return NextResponse.json(
        { success: false, error: deleteErr.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Order ${order.order_no} (${order.vehicle_name}) has been permanently deleted from database.`,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to delete order' },
      { status: 500 }
    );
  }
}
