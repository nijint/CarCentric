import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { findMatchingTechnician } from '@/lib/dispatch/autoAssign';
import { getAuthenticatedUser } from '@/lib/security/auth';
import { checkRateLimit, RATE_LIMIT_TIERS, getClientIP } from '@/lib/security/rateLimit';
import { verifyRequestOrigin } from '@/lib/security/csrfCors';
import { safeErrorResponse } from '@/lib/security/errors';
import { logAuditEvent } from '@/lib/security/audit';
import {
  validateVehicleRegNo,
  validateVIN,
  validateIndianPhone,
  validateIndianPincode,
  sanitizeString,
  sanitizeText,
} from '@/lib/security/validation';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  // 1. Rate Limiting (20 requests / min per IP)
  const rateLimitError = checkRateLimit(request, 'order_create', RATE_LIMIT_TIERS.ORDERS);
  if (rateLimitError) return rateLimitError;

  // 2. CSRF Origin Verification
  if (!verifyRequestOrigin(request)) {
    return NextResponse.json(
      { success: false, error: 'Cross-site request blocked.' },
      { status: 403 }
    );
  }

  // 3. Zero-Trust Authentication Check (Prevents IDOR & Unauthenticated Orders)
  const authUser = await getAuthenticatedUser();
  if (!authUser) {
    return NextResponse.json(
      { success: false, error: 'Authentication required. Please sign in to place an inspection order.' },
      { status: 401 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const {
      vehicleName,
      regNo,
      vin,
      city,
      locationPin,
      dealerName,
      landmark,
      streetAddress,
      pincode,
      hasPinnedLocation,
      latitude,
      longitude,
      sellerPhone,
      tier,
      price,
    } = body;

    // 4. Input Sanitization & Validation
    const cleanVehicleName = sanitizeString(vehicleName, 100);
    const cleanCity = sanitizeString(city, 60);

    if (!cleanVehicleName || !regNo || !cleanCity) {
      return NextResponse.json(
        { success: false, error: 'Vehicle name, registration number, and city are required.' },
        { status: 400 }
      );
    }

    // Validate Registration Number
    const regValidation = validateVehicleRegNo(String(regNo));
    if (!regValidation.isValid) {
      return NextResponse.json(
        { success: false, error: regValidation.error },
        { status: 400 }
      );
    }
    const cleanRegNo = regValidation.normalized!;

    // Optional PIN Code Validation (if provided)
    let cleanPincode = '';
    if (pincode && String(pincode).trim()) {
      const pinValidation = validateIndianPincode(String(pincode));
      if (!pinValidation.isValid) {
        return NextResponse.json(
          { success: false, error: pinValidation.error },
          { status: 400 }
        );
      }
      cleanPincode = pinValidation.normalized!;
    }

    // Optional VIN Validation
    let cleanVin: string | null = null;
    if (vin && String(vin).trim()) {
      const vinValidation = validateVIN(String(vin));
      if (!vinValidation.isValid) {
        return NextResponse.json(
          { success: false, error: vinValidation.error },
          { status: 400 }
        );
      }
      cleanVin = vinValidation.normalized!;
    }

    // Optional Seller Phone Validation
    let cleanSellerPhone = '';
    if (sellerPhone && String(sellerPhone).trim()) {
      const phoneValidation = validateIndianPhone(String(sellerPhone));
      if (!phoneValidation.isValid) {
        return NextResponse.json(
          { success: false, error: phoneValidation.error },
          { status: 400 }
        );
      }
      cleanSellerPhone = phoneValidation.normalized!;
    }

    // Whitelist Tier & Price
    const allowedTiers = ['STANDARD', 'PRO', 'LUXURY'] as const;
    const validatedTier = allowedTiers.includes(tier) ? tier : 'PRO';
    const validatedPrice = typeof price === 'number' && price > 0 && price < 50000 ? Math.round(price) : 2999;

    const supabase = createAdminClient();

    // 5. Anti-Fraud: Duplicate Active Booking Prevention
    let duplicateQuery = supabase
      .from('inspection_orders')
      .select('id, order_no, status')
      .in('status', ['BOOKED', 'IN_PROGRESS'])
      .eq('reg_no', cleanRegNo);

    const { data: existingActive } = await duplicateQuery.maybeSingle();
    if (existingActive) {
      return NextResponse.json(
        {
          success: false,
          error: `An active inspection order (${existingActive.order_no}) is already in progress for registration ${cleanRegNo}. Duplicate active bookings are prohibited.`,
        },
        { status: 409 }
      );
    }

    // 6. Generate Secure Order Number
    const cityCode = cleanCity.substring(0, 3).toUpperCase();
    const orderNo = `CC-${cityCode}-${Math.floor(1000 + Math.random() * 9000)}`;

    // 7. Format Location
    const cleanDealer = sanitizeString(dealerName, 100);
    const cleanStreet = sanitizeString(streetAddress, 150);
    const cleanLandmark = sanitizeString(landmark, 150);
    const cleanLocationPin = sanitizeString(locationPin, 200);

    const locationParts = [
      cleanDealer ? `Dealer: ${cleanDealer}` : null,
      cleanStreet || null,
      cleanLandmark ? `Landmark: ${cleanLandmark}` : null,
      cleanCity ? `${cleanCity}${cleanPincode ? ` - ${cleanPincode}` : ''}` : null,
      hasPinnedLocation && latitude && longitude ? `GPS: ${Number(latitude).toFixed(4)}, ${Number(longitude).toFixed(4)}` : null,
    ].filter(Boolean);
    const formattedLocation = locationParts.length > 0 ? locationParts.join(' • ') : (cleanLocationPin || cleanCity);

    // 8. Automatic Local Dispatch
    const matchedTechnician = await findMatchingTechnician(cleanCity);

    // Strictly enforce clientId from authenticated session (IDOR prevention)
    const effectiveClientId = authUser.role === 'ADMIN' && body.clientId ? body.clientId : authUser.id;

    const orderPayload = {
      order_no: orderNo,
      client_id: effectiveClientId,
      inspector_id: matchedTechnician?.id || null,
      vehicle_name: cleanVehicleName,
      reg_no: cleanRegNo,
      vin: cleanVin,
      city: cleanCity,
      location_pin: formattedLocation,
      seller_phone: cleanSellerPhone,
      tier: validatedTier,
      price: validatedPrice,
      status: 'BOOKED',
    };

    const { data: insertedOrder, error: insertError } = await supabase
      .from('inspection_orders')
      .insert(orderPayload)
      .select('*')
      .single();

    if (insertError) {
      return safeErrorResponse(insertError, 'Failed to create inspection order.', {
        status: 500,
        logPrefix: 'API/orders/create',
      });
    }

    // Initialize report_dossiers
    const serviceMeta = {
      dealer_name: cleanDealer || null,
      landmark: cleanLandmark || null,
      latitude: latitude ? Number(latitude) : null,
      longitude: longitude ? Number(longitude) : null,
      payment_status: 'PENDING',
      payment_method: null,
      arrived_at: null,
    };

    await supabase
      .from('report_dossiers')
      .upsert({
        order_id: insertedOrder.id,
        health_score: 88,
        grade: 'Grade A (Pending Audit)',
        paint_micrometer: {},
        obd_fault_logs: {
          service_meta: serviceMeta,
          dtc_codes: [],
          checklist: {},
          photos: [],
        },
        inspector_notes: sanitizeText('Booking logged. Dispatching field specialist to vehicle location.'),
      }, { onConflict: 'order_id' });

    // 9. Log Audit Event
    await logAuditEvent({
      eventType: 'ORDER_CREATED',
      userId: authUser.id,
      userRole: authUser.role,
      resourceType: 'inspection_orders',
      resourceId: insertedOrder.id,
      ipAddress: getClientIP(request),
      details: { orderNo, vehicleName: cleanVehicleName, regNo: cleanRegNo },
    });

    return NextResponse.json({
      success: true,
      order: insertedOrder,
      autoDispatched: Boolean(matchedTechnician),
      assignedTechnician: matchedTechnician
        ? {
            id: matchedTechnician.id,
            name: matchedTechnician.name,
            city: matchedTechnician.city,
            assignedInspectorId: matchedTechnician.assignedInspectorId,
          }
        : null,
      message: matchedTechnician
        ? `Order placed and automatically dispatched to ${matchedTechnician.name} (${matchedTechnician.city} Field Specialist).`
        : `Order placed. Standing by for local technician dispatch in ${cleanCity}.`,
    });
  } catch (err) {
    return safeErrorResponse(err, 'Server error creating order.', {
      status: 500,
      logPrefix: 'API/orders/create',
    });
  }
}
