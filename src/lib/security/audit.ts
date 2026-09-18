/**
 * Security Audit Logging Utility for CarCentric.
 * Writes critical security and modification events to the database and server log.
 */
import { createAdminClient } from '@/lib/supabase/admin';

export interface AuditEventParams {
  eventType:
    | 'ORDER_CREATED'
    | 'ORDER_ARRIVED'
    | 'ORDER_PAID'
    | 'ORDER_DELETED'
    | 'DOSSIER_PUBLISHED'
    | 'INSPECTOR_REGISTERED'
    | 'INSPECTOR_APPROVED'
    | 'INSPECTOR_REJECTED'
    | 'INSPECTION_CLAIMED'
    | 'ADMIN_STATUS_CHANGED'
    | 'SECURITY_VIOLATION'
    | 'RATE_LIMIT_HIT';
  userId?: string | null;
  userRole?: string | null;
  resourceType?: string;
  resourceId?: string;
  ipAddress?: string;
  details?: Record<string, any>;
}

export async function logAuditEvent(params: AuditEventParams): Promise<void> {
  const timestamp = new Date().toISOString();

  // 1. Structured log to server console
  console.log(
    `[SECURITY_AUDIT] ${timestamp} | Event: ${params.eventType} | User: ${params.userId || 'ANON'} (${params.userRole || 'NONE'}) | Resource: ${params.resourceType || 'UNKNOWN'}:${params.resourceId || 'N/A'} | IP: ${params.ipAddress || 'UNKNOWN'}`
  );

  // 2. Persist to Supabase public.audit_logs table if accessible
  try {
    const supabase = createAdminClient();
    await supabase.from('audit_logs').insert({
      event_type: params.eventType,
      user_id: params.userId || null,
      user_role: params.userRole || null,
      resource_type: params.resourceType || null,
      resource_id: params.resourceId || null,
      ip_address: params.ipAddress || null,
      details: params.details || {},
      created_at: timestamp,
    });
  } catch (err) {
    // Non-blocking fallback
    console.warn('[SECURITY_AUDIT] DB write notice (table may be pending migration):', err);
  }
}
