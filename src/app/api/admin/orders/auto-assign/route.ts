import { NextRequest, NextResponse } from 'next/server';
import { autoAssignAllPendingOrders, autoAssignOrder } from '@/lib/dispatch/autoAssign';
import { requireAuth } from '@/lib/security/auth';
import { checkRateLimit, RATE_LIMIT_TIERS } from '@/lib/security/rateLimit';
import { verifyRequestOrigin } from '@/lib/security/csrfCors';
import { safeErrorResponse } from '@/lib/security/errors';
import { sanitizeString, isUUID } from '@/lib/security/validation';

export const dynamic = 'force-dynamic';

// POST: Run automatic same-location dispatch (Strictly Admin only)
export async function POST(request: NextRequest) {
  // 1. Rate Limiting
  const rateLimitError = checkRateLimit(request, 'admin_auto_assign', RATE_LIMIT_TIERS.ADMIN);
  if (rateLimitError) return rateLimitError;

  // 2. CSRF Origin Verification
  if (!verifyRequestOrigin(request)) {
    return NextResponse.json({ success: false, error: 'Cross-site request blocked.' }, { status: 403 });
  }

  // 3. Strict Admin RBAC Check
  const authCheck = await requireAuth(request, ['ADMIN']);
  if (!authCheck.authenticated) {
    return authCheck.response!;
  }

  try {
    const body = await request.json().catch(() => ({}));
    const { orderId, city } = body;

    // If specific orderId is provided, auto-assign that one
    if (orderId && city) {
      const cleanOrderId = sanitizeString(orderId, 50);
      const cleanCity = sanitizeString(city, 60);

      const result = await autoAssignOrder(cleanOrderId, cleanCity);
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
  } catch (err) {
    return safeErrorResponse(err, 'Server error running automated dispatch.', {
      status: 500,
      logPrefix: 'API/admin/orders/auto-assign',
    });
  }
}
