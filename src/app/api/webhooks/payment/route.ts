import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { createAdminClient } from '@/lib/supabase/admin';
import { logAuditEvent } from '@/lib/security/audit';
import { getClientIP } from '@/lib/security/rateLimit';

export const dynamic = 'force-dynamic';

/**
 * Payment Webhook Handler (Checklist items 47 & 48)
 * Verifies cryptographic HMAC SHA-256 webhook signatures from payment providers
 * (e.g. Razorpay, Stripe, Cashfree) before processing payment status updates.
 */
export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get('x-webhook-signature') || request.headers.get('x-razorpay-signature');
    const secret = process.env.PAYMENT_WEBHOOK_SECRET || process.env.RAZORPAY_WEBHOOK_SECRET;

    // In production, signature and secret are mandatory
    if (process.env.NODE_ENV === 'production' && !secret) {
      console.error('[Webhooks/Payment] PAYMENT_WEBHOOK_SECRET is not configured on server.');
      return NextResponse.json({ success: false, error: 'Webhook service configuration error' }, { status: 500 });
    }

    if (secret) {
      if (!signature) {
        console.warn('[Webhooks/Payment] Missing webhook signature header.');
        return NextResponse.json({ success: false, error: 'Missing signature header' }, { status: 400 });
      }

      const expectedSignature = crypto
        .createHmac('sha256', secret)
        .update(rawBody)
        .digest('hex');

      // Constant-time comparison to prevent timing attacks
      const signatureBuffer = Buffer.from(signature, 'utf8');
      const expectedBuffer = Buffer.from(expectedSignature, 'utf8');

      if (
        signatureBuffer.length !== expectedBuffer.length ||
        !crypto.timingSafeEqual(signatureBuffer, expectedBuffer)
      ) {
        console.warn('[Webhooks/Payment] Webhook HMAC signature mismatch. Possible spoofing attempt.');
        await logAuditEvent({
          eventType: 'SECURITY_VIOLATION',
          resourceType: 'webhook',
          ipAddress: getClientIP(request),
          details: { reason: 'Webhook signature verification failed' },
        });

        return NextResponse.json({ success: false, error: 'Invalid webhook signature' }, { status: 401 });
      }
    }

    const event = JSON.parse(rawBody);
    const { orderId, paymentStatus, transactionRef, amount } = event;

    if (orderId && paymentStatus === 'SUCCESS') {
      const supabase = createAdminClient();

      const { data: order } = await supabase
        .from('inspection_orders')
        .select('id, order_no, report_dossiers(*)')
        .or(`id.eq.${orderId},order_no.eq.${orderId}`)
        .maybeSingle();

      if (order) {
        const rawDossier = order.report_dossiers;
        const existingDossier = Array.isArray(rawDossier) ? rawDossier[0] : rawDossier;
        const existingObdLogs = existingDossier?.obd_fault_logs || {};
        const existingMeta = existingObdLogs.service_meta || {};

        const updatedServiceMeta = {
          ...existingMeta,
          payment_status: 'PAID',
          payment_method: 'ONLINE_VERIFIED',
          paid_at: new Date().toISOString(),
          amount_paid: amount || 2999,
          transaction_ref: transactionRef || `WEBHOOK-TXN-${Date.now()}`,
        };

        await supabase
          .from('report_dossiers')
          .upsert({
            order_id: order.id,
            health_score: existingDossier?.health_score || 88,
            grade: existingDossier?.grade || 'Grade A',
            paint_micrometer: existingDossier?.paint_micrometer || {},
            obd_fault_logs: { ...existingObdLogs, service_meta: updatedServiceMeta },
            inspector_notes: existingDossier?.inspector_notes || 'Online payment verified via signed gateway webhook.',
          }, { onConflict: 'order_id' });

        await logAuditEvent({
          eventType: 'ORDER_PAID',
          resourceType: 'inspection_orders',
          resourceId: order.id,
          ipAddress: getClientIP(request),
          details: { orderNo: order.order_no, paymentMethod: 'ONLINE_VERIFIED', transactionRef },
        });
      }
    }

    return NextResponse.json({ success: true, received: true });
  } catch (err: any) {
    console.error('[Webhooks/Payment] Error processing webhook:', err);
    return NextResponse.json({ success: false, error: 'Webhook processing error' }, { status: 400 });
  }
}
