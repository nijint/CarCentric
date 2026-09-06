import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { findMatchingTechnician } from '@/lib/dispatch/autoAssign';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      clientId,
      vehicleName,
      regNo,
      vin,
      city,
      locationPin,
      dealerName,
      landmark,
      latitude,
      longitude,
      sellerPhone,
      tier,
      price,
    } = body;

    if (!clientId || !vehicleName || !regNo || !city) {
      return NextResponse.json(
        { success: false, error: 'Client ID, vehicle name, registration number, and city are required.' },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // 1. Generate Order Number
    const cityCode = city.substring(0, 3).toUpperCase();
    const orderNo = `CC-${cityCode}-${Math.floor(1000 + Math.random() * 9000)}`;

    // 2. Format rich location pin
    const locationParts = [
      dealerName ? `Dealer: ${dealerName}` : null,
      landmark || locationPin || null,
      latitude && longitude ? `GPS: ${Number(latitude).toFixed(4)}, ${Number(longitude).toFixed(4)}` : null,
    ].filter(Boolean);
    const formattedLocation = locationParts.length > 0 ? locationParts.join(' • ') : (locationPin || city);

    // 3. AUTOMATIC SAME-LOCATION DISPATCH
    // Look up an active certified technician registered in this exact city
    const matchedTechnician = await findMatchingTechnician(city);

    const orderPayload: any = {
      order_no: orderNo,
      client_id: clientId,
      inspector_id: matchedTechnician?.id || null,
      vehicle_name: vehicleName,
      reg_no: regNo,
      vin: vin || null,
      city: city,
      location_pin: formattedLocation,
      seller_phone: sellerPhone || '',
      tier: tier || 'PRO',
      price: price || 2999,
      status: 'BOOKED',
    };

    const { data: insertedOrder, error: insertError } = await supabase
      .from('inspection_orders')
      .insert(orderPayload)
      .select('*')
      .single();

    if (insertError) {
      console.error('[API/orders/create] Supabase insert error:', insertError);
      return NextResponse.json(
        { success: false, error: insertError.message },
        { status: 500 }
      );
    }

    // Initialize report_dossiers with initial service metadata
    const serviceMeta: any = {
      dealer_name: dealerName || null,
      landmark: landmark || null,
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
        inspector_notes: 'Booking logged. Dispatching field specialist to vehicle location.',
      }, { onConflict: 'order_id' });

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
        : `Order placed. Standing by for local technician dispatch in ${city}.`,
    });
  } catch (err: any) {
    console.error('[API/orders/create] Unexpected server error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Server error creating order.' },
      { status: 500 }
    );
  }
}
