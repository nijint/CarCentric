import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAuth } from '@/lib/security/auth';
import { checkRateLimit, RATE_LIMIT_TIERS, getClientIP } from '@/lib/security/rateLimit';
import { verifyRequestOrigin } from '@/lib/security/csrfCors';
import { safeErrorResponse } from '@/lib/security/errors';
import { logAuditEvent } from '@/lib/security/audit';
import { isUUID } from '@/lib/security/validation';

export const dynamic = 'force-dynamic';

// GET all inspection orders for Admin Command Center (Strictly Admin only)
export async function GET(request: NextRequest) {
  // 1. Rate Limiting
  const rateLimitError = checkRateLimit(request, 'admin_orders_get', RATE_LIMIT_TIERS.ADMIN);
  if (rateLimitError) return rateLimitError;

  // 2. Strict Server-Side Admin RBAC Check
  const authCheck = await requireAuth(request, ['ADMIN']);
  if (!authCheck.authenticated) {
    return authCheck.response!;
  }

  try {
    const { searchParams } = new URL(request.url);
    const limit = Math.min(Math.max(parseInt(searchParams.get('limit') || '100', 10), 1), 100);

    const supabase = createAdminClient();

    // Automatically sweep and auto-assign any unassigned orders to local technicians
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
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      return safeErrorResponse(error, 'Failed to load inspection orders.', {
        status: 500,
        logPrefix: 'API/admin/orders',
      });
    }

    return NextResponse.json({
      success: true,
      orders: orders || [],
    });
  } catch (err) {
    return safeErrorResponse(err, 'Server error loading orders.', {
      status: 500,
      logPrefix: 'API/admin/orders',
    });
  }
}

// PATCH to update order status or assign inspector (Strictly Admin only)
export async function PATCH(request: NextRequest) {
  // 1. Rate Limiting
  const rateLimitError = checkRateLimit(request, 'admin_orders_patch', RATE_LIMIT_TIERS.ADMIN);
  if (rateLimitError) return rateLimitError;

  // 2. CSRF Origin Verification
  if (!verifyRequestOrigin(request)) {
    return NextResponse.json({ success: false, error: 'Cross-site request blocked.' }, { status: 403 });
  }

  // 3. Strict Server-Side Admin RBAC Check
  const authCheck = await requireAuth(request, ['ADMIN']);
  if (!authCheck.authenticated || !authCheck.user) {
    return authCheck.response!;
  }

  try {
    const body = await request.json().catch(() => ({}));
    const { id, status, inspectorId } = body;

    if (!id || typeof id !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Valid Order ID is required.' },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // Mass assignment prevention: explicit field whitelist
    const updates: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    const allowedStatuses = ['BOOKED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];
    if (status) {
      if (!allowedStatuses.includes(status)) {
        return NextResponse.json(
          { success: false, error: `Invalid order status. Allowed values: ${allowedStatuses.join(', ')}` },
          { status: 400 }
        );
      }
      updates.status = status;
    }

    if (inspectorId !== undefined) {
      if (inspectorId && !isUUID(inspectorId)) {
        return NextResponse.json(
          { success: false, error: 'Invalid Inspector profile UUID.' },
          { status: 400 }
        );
      }
      updates.inspector_id = inspectorId || null;
    }

    const { error } = await supabase
      .from('inspection_orders')
      .update(updates)
      .eq('id', id);

    if (error) {
      return safeErrorResponse(error, 'Failed to update order.', {
        status: 500,
        logPrefix: 'API/admin/orders',
      });
    }

    // 4. Log Admin Security Audit
    await logAuditEvent({
      eventType: 'ADMIN_STATUS_CHANGED',
      userId: authCheck.user.id,
      userRole: authCheck.user.role,
      resourceType: 'inspection_orders',
      resourceId: id,
      ipAddress: getClientIP(request),
      details: { updates },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    return safeErrorResponse(err, 'Server error updating order.', {
      status: 500,
      logPrefix: 'API/admin/orders',
    });
  }
}
