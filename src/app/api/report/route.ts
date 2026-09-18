import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAuthenticatedUser } from '@/lib/security/auth';
import { checkRateLimit, RATE_LIMIT_TIERS, getClientIP } from '@/lib/security/rateLimit';
import { verifyRequestOrigin } from '@/lib/security/csrfCors';
import { safeErrorResponse } from '@/lib/security/errors';
import { logAuditEvent } from '@/lib/security/audit';
import { validateBase64DataUrl, sanitizeJpegExif } from '@/lib/security/fileUpload';
import { sanitizeString, sanitizeText, isUUID } from '@/lib/security/validation';

export const dynamic = 'force-dynamic';

// GET: Retrieve vehicle order and forensic dossier with PII protection
export async function GET(request: NextRequest) {
  // 1. Rate Limiting
  const rateLimitError = checkRateLimit(request, 'report_get', RATE_LIMIT_TIERS.PUBLIC);
  if (rateLimitError) return rateLimitError;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (!id) {
    return NextResponse.json({ error: 'Order ID is required' }, { status: 400 });
  }

  try {
    const supabase = createAdminClient();
    const isTargetUuid = isUUID(id);

    let query = supabase.from('inspection_orders').select('*, report_dossiers(*)');
    if (isTargetUuid) {
      query = query.eq('id', id);
    } else {
      query = query.eq('order_no', id);
    }

    const { data: order, error } = await query.maybeSingle();

    if (error || !order) {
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

    // 2. Data Minimization & PII Redaction (Checklist Item 50):
    // If the viewer is NOT the order client, assigned inspector, or admin, redact personal phone numbers
    const authUser = await getAuthenticatedUser();
    const isParty = authUser && (
      authUser.role === 'ADMIN' ||
      authUser.id === order.client_id ||
      authUser.id === order.inspector_id
    );

    if (!isParty) {
      // Redact sensitive personal contact numbers from public shareable view
      if (order.seller_phone) {
        order.seller_phone = '••••••••' + String(order.seller_phone).slice(-2);
      }
      if (order.inspector_phone) {
        order.inspector_phone = '••••••••' + String(order.inspector_phone).slice(-2);
      }
    }

    return NextResponse.json({ order });
  } catch (err) {
    return safeErrorResponse(err, 'Server error retrieving dossier.', {
      status: 500,
      logPrefix: 'API/report',
    });
  }
}

// POST: Save and publish completed inspection dossier (Assigned Inspector or Admin only)
export async function POST(request: NextRequest) {
  // 1. Rate Limiting
  const rateLimitError = checkRateLimit(request, 'report_post', RATE_LIMIT_TIERS.REPORTS);
  if (rateLimitError) return rateLimitError;

  // 2. CSRF Origin Verification
  if (!verifyRequestOrigin(request)) {
    return NextResponse.json({ success: false, error: 'Cross-site request blocked.' }, { status: 403 });
  }

  // 3. Zero-Trust Authentication & RBAC Check
  const authUser = await getAuthenticatedUser();
  if (!authUser) {
    return NextResponse.json(
      { success: false, error: 'Authentication required to publish vehicle forensic dossier.' },
      { status: 401 }
    );
  }

  if (authUser.role !== 'INSPECTOR' && authUser.role !== 'ADMIN') {
    return NextResponse.json(
      { success: false, error: 'Access denied. Only certified field inspectors or administrators can publish dossiers.' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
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

    if (!orderId || typeof orderId !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Valid Order ID is required to publish dossier.' },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // 4. Resolve order UUID & Verify Assigned Inspector / Ownership (IDOR Prevention)
    const isTargetUuid = isUUID(orderId);
    let orderLookup = supabase.from('inspection_orders').select('id, order_no, vehicle_name, inspector_id, client_id');
    if (isTargetUuid) {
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

    // Enforce that only the assigned inspector or admin can publish
    if (authUser.role !== 'ADMIN' && targetOrder.inspector_id !== authUser.id) {
      return NextResponse.json(
        { success: false, error: 'Access denied. You are not assigned as the lead inspector for this order.' },
        { status: 403 }
      );
    }

    const realOrderId = targetOrder.id;

    // 5. Sanitize Evidence Photographs & Strip EXIF Location Markers
    const sanitizedPhotos: any[] = [];
    if (Array.isArray(photos)) {
      for (const photo of photos.slice(0, 20)) { // limit to max 20 photos
        if (photo && typeof photo.dataUrl === 'string') {
          const imgValidation = validateBase64DataUrl(photo.dataUrl, ['jpeg', 'jpg', 'png', 'webp'], 6 * 1024 * 1024);
          if (imgValidation.isValid && imgValidation.buffer) {
            // Strip EXIF
            const cleanBuffer = sanitizeJpegExif(imgValidation.buffer);
            const cleanDataUrl = `data:image/${imgValidation.detectedType || 'jpeg'};base64,${cleanBuffer.toString('base64')}`;

            sanitizedPhotos.push({
              id: sanitizeString(photo.id, 50) || `photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              name: sanitizeString(photo.name, 100) || 'inspection-photo.jpg',
              category: sanitizeString(photo.category, 50) || 'General',
              caption: sanitizeString(photo.caption, 150) || '',
              dataUrl: cleanDataUrl,
            });
          }
        }
      }
    }

    // 6. Fetch existing dossier to preserve service_meta
    const { data: existingDossier } = await supabase
      .from('report_dossiers')
      .select('obd_fault_logs')
      .eq('order_id', realOrderId)
      .maybeSingle();

    const existingMeta = existingDossier?.obd_fault_logs?.service_meta || {};
    const mergedMeta = {
      ...existingMeta,
      ...(typeof body.serviceMeta === 'object' ? body.serviceMeta : {}),
      audit_completed_at: new Date().toISOString(),
      lead_inspector_id: authUser.id,
    };

    // 7. Validate Health Score & Grade
    const rawScore = Number(healthScore);
    const cleanHealthScore = !isNaN(rawScore) ? Math.max(10, Math.min(100, Math.round(rawScore))) : 88;
    const cleanGrade = sanitizeString(grade, 50) || 'Grade A';
    const cleanInspectorNotes = sanitizeText(inspectorNotes, 2000) || 'Field forensic inspection completed.';

    // Package OBD fault logs
    const packagedObdLogs = {
      ...(typeof obdFaultLogs === 'object' ? obdFaultLogs : {}),
      service_meta: mergedMeta,
      photos: sanitizedPhotos,
      checklist: typeof checklist === 'object' ? checklist : {},
    };

    // Upsert into report_dossiers
    const dossierPayload = {
      order_id: realOrderId,
      health_score: cleanHealthScore,
      grade: cleanGrade,
      paint_micrometer: typeof paintMicrometer === 'object' ? paintMicrometer : {},
      obd_fault_logs: packagedObdLogs,
      inspector_notes: cleanInspectorNotes,
    };

    const { data: dossier, error: dossierError } = await supabase
      .from('report_dossiers')
      .upsert(dossierPayload, { onConflict: 'order_id' })
      .select('*')
      .single();

    if (dossierError) {
      return safeErrorResponse(dossierError, 'Failed to update inspection dossier.', {
        status: 500,
        logPrefix: 'API/report',
      });
    }

    // 8. Update inspection_orders status to COMPLETED & health_score
    const orderUpdates: Record<string, any> = {
      status: 'COMPLETED',
      health_score: cleanHealthScore,
      updated_at: new Date().toISOString(),
    };
    if (fairPrice) orderUpdates.fair_price = sanitizeString(String(fairPrice), 30);
    if (askingPrice) orderUpdates.asking_price = sanitizeString(String(askingPrice), 30);

    await supabase
      .from('inspection_orders')
      .update(orderUpdates)
      .eq('id', realOrderId);

    // 9. Log Audit Event
    await logAuditEvent({
      eventType: 'DOSSIER_PUBLISHED',
      userId: authUser.id,
      userRole: authUser.role,
      resourceType: 'report_dossiers',
      resourceId: dossier?.id,
      ipAddress: getClientIP(request),
      details: { orderNo: targetOrder.order_no, healthScore: cleanHealthScore, grade: cleanGrade },
    });

    return NextResponse.json({
      success: true,
      message: `Forensic dossier for ${targetOrder.vehicle_name} published successfully.`,
      dossierId: dossier?.id,
      orderId: realOrderId,
      orderNo: targetOrder.order_no,
    });
  } catch (err) {
    return safeErrorResponse(err, 'Server error publishing dossier.', {
      status: 500,
      logPrefix: 'API/report',
    });
  }
}
