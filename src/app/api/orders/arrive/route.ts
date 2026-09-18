import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAuthenticatedUser } from '@/lib/security/auth';
import { checkRateLimit, RATE_LIMIT_TIERS, getClientIP } from '@/lib/security/rateLimit';
import { verifyRequestOrigin } from '@/lib/security/csrfCors';
import { safeErrorResponse } from '@/lib/security/errors';
import { logAuditEvent } from '@/lib/security/audit';
import { sanitizeText, isUUID } from '@/lib/security/validation';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  // 1. Rate Limiting
  const rateLimitError = checkRateLimit(request, 'order_arrive', RATE_LIMIT_TIERS.ORDERS);
  if (rateLimitError) return rateLimitError;

  // 2. CSRF Origin Verification
  if (!verifyRequestOrigin(request)) {
    return NextResponse.json({ success: false, error: 'Cross-site request blocked.' }, { status: 403 });
  }

  // 3. Server-side Authentication & Role Verification (Inspector or Admin)
  const authUser = await getAuthenticatedUser();
  if (!authUser) {
    return NextResponse.json(
      { success: false, error: 'Authentication required. Please sign in as a certified field specialist.' },
      { status: 401 }
    );
  }

  if (authUser.role !== 'INSPECTOR' && authUser.role !== 'ADMIN') {
    return NextResponse.json(
      { success: false, error: 'Access denied. Only certified field inspectors or administrators can mark arrival.' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const { orderId, arrivalNote, techCoordinates } = body;

    if (!orderId || typeof orderId !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Valid Order ID is required to record technician arrival.' },
        { status: 400 }
      );
    }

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

    // 5. IDOR & Ownership Enforcement: Inspector must be assigned to this order or be an admin
    if (authUser.role !== 'ADMIN' && order.inspector_id !== authUser.id) {
      return NextResponse.json(
        { success: false, error: 'Access denied. You are not assigned to this inspection order.' },
        { status: 403 }
      );
    }

    const realOrderId = order.id;
    const arrivalTime = new Date().toISOString();
    const cleanArrivalNote = sanitizeText(arrivalNote, 500) || 'Technician checked in on-site at dealer/car location.';

    // 6. Update order status to IN_PROGRESS if currently BOOKED
    if (order.status === 'BOOKED') {
      await supabase
        .from('inspection_orders')
        .update({
          status: 'IN_PROGRESS',
          updated_at: arrivalTime,
        })
        .eq('id', realOrderId);
    }

    // 7. Update report_dossiers service_meta
    const rawDossier = order.report_dossiers;
    const existingDossier = Array.isArray(rawDossier) ? rawDossier[0] : rawDossier;

    const existingObdLogs = existingDossier?.obd_fault_logs || {};
    const existingMeta = existingObdLogs.service_meta || {};

    const updatedServiceMeta = {
      ...existingMeta,
      arrived_at: arrivalTime,
      arrival_note: cleanArrivalNote,
      tech_coordinates: typeof techCoordinates === 'string' ? sanitizeText(techCoordinates, 100) : techCoordinates || null,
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

    // 8. Log Audit Event
    await logAuditEvent({
      eventType: 'ORDER_ARRIVED',
      userId: authUser.id,
      userRole: authUser.role,
      resourceType: 'inspection_orders',
      resourceId: realOrderId,
      ipAddress: getClientIP(request),
      details: { orderNo: order.order_no, arrivalTime },
    });

    return NextResponse.json({
      success: true,
      message: `Technician arrival confirmed on-site for ${order.vehicle_name} (${order.order_no}).`,
      arrivedAt: arrivalTime,
      orderStatus: 'IN_PROGRESS',
      orderNo: order.order_no,
    });
  } catch (err) {
    return safeErrorResponse(err, 'Server error recording arrival.', {
      status: 500,
      logPrefix: 'API/orders/arrive',
    });
  }
}
