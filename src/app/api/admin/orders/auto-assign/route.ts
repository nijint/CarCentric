import { NextRequest, NextResponse } from 'next/server';
import { autoAssignAllPendingOrders, autoAssignOrder } from '@/lib/dispatch/autoAssign';

export const dynamic = 'force-dynamic';

// POST: Run automatic same-location dispatch
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { orderId, city } = body;

    // If specific orderId is provided, auto-assign that one
    if (orderId && city) {
      const result = await autoAssignOrder(orderId, city);
      return NextResponse.json({
        success: true,
        ...result,
      });
    }

    // Otherwise, run a bulk sweep of all unassigned pending orders
    const sweepResult = await autoAssignAllPendingOrders();
    return NextResponse.json({
      success: true,
      ...sweepResult,
      message: `Dispatched ${sweepResult.assignedCount} of ${sweepResult.totalUnassigned} unassigned orders to their local technicians.`,
    });
  } catch (err: any) {
    console.error('[API/admin/orders/auto-assign] Error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Server error running automated dispatch.' },
      { status: 500 }
    );
  }
}
