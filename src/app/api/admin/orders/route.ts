import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

// GET all inspection orders for Admin Command Center (bypasses RLS)
export async function GET() {
  try {
    const supabase = createAdminClient();

    // Automatically sweep and auto-assign any unassigned orders to their local technicians
    try {
      const { data: unassignedCheck } = await supabase
        .from('inspection_orders')
        .select('id')
        .is('inspector_id', null)
        .in('status', ['BOOKED', 'IN_PROGRESS'])
        .limit(1);

      if (unassignedCheck && unassignedCheck.length > 0) {
        const { autoAssignAllPendingOrders } = await import('@/lib/dispatch/autoAssign');
        await autoAssignAllPendingOrders();
      }
    } catch (sweepErr) {
      console.warn('[API/admin/orders] Auto-assign sweep notice:', sweepErr);
    }

    const { data: orders, error } = await supabase
      .from('inspection_orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[API/admin/orders] Supabase error:', error);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      orders: orders || [],
    });
  } catch (err: any) {
    console.error('[API/admin/orders] Unexpected error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Server error loading orders.' },
      { status: 500 }
    );
  }
}

// PATCH to update order status or assign inspector
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, status, inspectorId } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Order ID is required.' },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();
    const updates: any = {
      updated_at: new Date().toISOString(),
    };

    if (status) updates.status = status;
    if (inspectorId !== undefined) updates.inspector_id = inspectorId || null;

    const { error } = await supabase
      .from('inspection_orders')
      .update(updates)
      .eq('id', id);

    if (error) {
      console.error('[API/admin/orders] Update error:', error);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('[API/admin/orders] Unexpected error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Server error updating order.' },
      { status: 500 }
    );
  }
}
