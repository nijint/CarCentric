import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAuth, getAuthenticatedUser } from '@/lib/security/auth';
import { checkRateLimit, RATE_LIMIT_TIERS, getClientIP } from '@/lib/security/rateLimit';
import { verifyRequestOrigin } from '@/lib/security/csrfCors';
import { safeErrorResponse } from '@/lib/security/errors';
import { logAuditEvent } from '@/lib/security/audit';
import { maskAadhaar } from '@/lib/aadhaar';
import { validateBase64DataUrl } from '@/lib/security/fileUpload';
import {
  validateIndianPhone,
  validatePasswordStrength,
  sanitizeString,
  sanitizeText,
  isUUID,
} from '@/lib/security/validation';

export const dynamic = 'force-dynamic';

// Submit Inspector Registration (Public application)
export async function POST(request: NextRequest) {
  // 1. Rate Limiting (5 per minute per IP)
  const rateLimitError = checkRateLimit(request, 'inspector_register', RATE_LIMIT_TIERS.REGISTRATION);
  if (rateLimitError) return rateLimitError;

  // 2. CSRF Origin Verification
  if (!verifyRequestOrigin(request)) {
    return NextResponse.json({ success: false, error: 'Cross-site request blocked.' }, { status: 403 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const {
      fullName,
      phone,
      email,
      password,
      city,
      expYears,
      oemExperience,
      certifications,
      certificationPdfName,
      certificationPdfData,
      specialization,
      govIdType,
      licenseNo,
      aadhaarNo,
      aadhaarVerified,
      aadhaarRef,
      toolsOwned,
      userId,
    } = body;

    const cleanFullName = sanitizeString(fullName, 100);
    const cleanEmail = String(email || '').trim().toLowerCase();

    if (!cleanFullName || !phone || !cleanEmail) {
      return NextResponse.json(
        { success: false, error: 'Full name, phone, and email are required.' },
        { status: 400 }
      );
    }

    // Phone validation
    const phoneValidation = validateIndianPhone(String(phone));
    if (!phoneValidation.isValid) {
      return NextResponse.json(
        { success: false, error: phoneValidation.error },
        { status: 400 }
      );
    }
    const cleanPhone = phoneValidation.normalized!;

    // Email format check
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    // Password strength check if provided
    if (password) {
      const pwdValidation = validatePasswordStrength(String(password));
      if (!pwdValidation.isValid) {
        return NextResponse.json(
          { success: false, error: pwdValidation.error },
          { status: 400 }
        );
      }
    }

    // PDF Magic Bytes & Signature Verification
    if (certificationPdfData) {
      const pdfValidation = validateBase64DataUrl(String(certificationPdfData), ['pdf'], 10 * 1024 * 1024);
      if (!pdfValidation.isValid) {
        return NextResponse.json(
          { success: false, error: `Certification file rejected: ${pdfValidation.error}` },
          { status: 400 }
        );
      }
    }

    const supabase = createAdminClient();

    // 3. Security Fix: Account Takeover Prevention
    // Check if user is already authenticated
    const currentSessionUser = await getAuthenticatedUser();
    let createdUserId: string | null = currentSessionUser?.id || null;

    if (!createdUserId && password) {
      // Check if user already exists in auth
      const { data: listData } = await supabase.auth.admin.listUsers();
      const existingUser = listData?.users?.find((u) => u.email?.toLowerCase() === cleanEmail);

      if (existingUser) {
        // DO NOT overwrite password! Require applicant to log in
        return NextResponse.json(
          {
            success: false,
            error: 'An account with this email already exists. Please log in before submitting your inspector application.',
          },
          { status: 409 }
        );
      }

      // Create new user account safely
      const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
        email: cleanEmail,
        password: String(password),
        email_confirm: true,
        user_metadata: {
          name: cleanFullName,
          phone: cleanPhone,
          role: 'CLIENT', // Initial role is CLIENT until admin approves registration
          city: sanitizeString(city, 60) || 'Bengaluru',
          expYears: parseInt(expYears) || 5,
        },
      });

      if (authUser?.user) {
        createdUserId = authUser.user.id;
      } else if (authError) {
        return safeErrorResponse(authError, 'Failed to create user account for registration.', {
          status: 400,
          logPrefix: 'API/inspector/register',
        });
      }
    } else if (!createdUserId && userId && isUUID(userId)) {
      createdUserId = userId;
    }

    // 4. Mask sensitive identification (Aadhaar / Gov ID) before storage
    const rawAadhaar = aadhaarNo || licenseNo;
    const maskedAadhaar = rawAadhaar ? maskAadhaar(String(rawAadhaar)) : null;
    const cleanCity = sanitizeString(city, 60) || 'Bengaluru';

    const fullPayload: Record<string, any> = {
      full_name: cleanFullName,
      phone: cleanPhone,
      email: cleanEmail,
      city: cleanCity,
      exp_years: Math.min(Math.max(parseInt(expYears) || 5, 1), 50),
      oem_experience: oemExperience ? sanitizeText(oemExperience, 500) : null,
      certifications: certifications ? sanitizeText(certifications, 500) : null,
      certification_pdf_name: certificationPdfName ? sanitizeString(certificationPdfName, 100) : null,
      certification_pdf_data: certificationPdfData ? String(certificationPdfData).slice(0, 500000) : null,
      specialization: sanitizeString(specialization, 100) || 'Structural & Chassis Forensics',
      gov_id_type: sanitizeString(govIdType, 50) || 'Aadhaar Card',
      license_no: maskedAadhaar,
      aadhaar_no: maskedAadhaar,
      aadhaar_verified: Boolean(aadhaarVerified),
      aadhaar_ref: aadhaarRef ? sanitizeString(aadhaarRef, 50) : null,
      tools_owned: Array.isArray(toolsOwned) ? toolsOwned.map((t) => sanitizeString(t, 50)) : [],
      status: 'PENDING',
      user_id: createdUserId,
    };

    const { data: inserted, error: insertError } = await supabase
      .from('inspector_registrations')
      .insert(fullPayload)
      .select('id')
      .single();

    if (insertError) {
      return safeErrorResponse(insertError, 'Failed to record inspector registration.', {
        status: 500,
        logPrefix: 'API/inspector/register',
      });
    }

    // 5. Audit Log Registration
    await logAuditEvent({
      eventType: 'INSPECTOR_REGISTERED',
      userId: createdUserId,
      resourceType: 'inspector_registrations',
      resourceId: inserted?.id,
      ipAddress: getClientIP(request),
      details: { email: cleanEmail, city: cleanCity },
    });

    return NextResponse.json({
      success: true,
      id: inserted?.id || `REG-${Date.now().toString().slice(-4)}`,
    });
  } catch (err) {
    return safeErrorResponse(err, 'Server error submitting application.', {
      status: 500,
      logPrefix: 'API/inspector/register',
    });
  }
}

// Get all Inspector Registrations (Strictly Admin only)
export async function GET(request: NextRequest) {
  // 1. Rate Limiting
  const rateLimitError = checkRateLimit(request, 'inspector_registrations_get', RATE_LIMIT_TIERS.ADMIN);
  if (rateLimitError) return rateLimitError;

  // 2. Strict Server-Side Admin RBAC Check
  const authCheck = await requireAuth(request, ['ADMIN']);
  if (!authCheck.authenticated) {
    return authCheck.response!;
  }

  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from('inspector_registrations')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      return safeErrorResponse(error, 'Failed to fetch registrations.', {
        status: 500,
        logPrefix: 'API/inspector/register',
      });
    }

    const processed = (data || []).map((item: any) => {
      let meta: any = {};
      if (item.admin_notes && item.admin_notes.startsWith('[VERIFIED_META]')) {
        try {
          meta = JSON.parse(item.admin_notes.replace('[VERIFIED_META]', ''));
        } catch {
          // ignore
        }
      }

      return {
        ...item,
        certification_pdf_name: item.certification_pdf_name || meta.certification_pdf_name,
        certification_pdf_data: item.certification_pdf_data || meta.certification_pdf_data,
        aadhaar_no: item.aadhaar_no || (meta.aadhaar_no ? maskAadhaar(meta.aadhaar_no) : null),
        aadhaar_verified: item.aadhaar_verified ?? meta.aadhaar_verified,
        aadhaar_ref: item.aadhaar_ref || meta.aadhaar_ref,
        admin_notes: item.admin_notes?.startsWith('[VERIFIED_META]') ? null : item.admin_notes,
      };
    });

    return NextResponse.json({ success: true, registrations: processed });
  } catch (err) {
    return safeErrorResponse(err, 'Server error fetching registrations.', {
      status: 500,
      logPrefix: 'API/inspector/register',
    });
  }
}

// Update Inspector Registration Status (Approve/Reject - Strictly Admin only)
export async function PATCH(request: NextRequest) {
  // 1. Rate Limiting
  const rateLimitError = checkRateLimit(request, 'inspector_registrations_patch', RATE_LIMIT_TIERS.ADMIN);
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
    const { id, status, adminNotes, assignedTechId } = body;

    if (!id || !status) {
      return NextResponse.json(
        { success: false, error: 'Registration ID and status are required.' },
        { status: 400 }
      );
    }

    if (!['APPROVED', 'REJECTED', 'PENDING'].includes(status)) {
      return NextResponse.json({ success: false, error: 'Invalid status value.' }, { status: 400 });
    }

    const supabase = createAdminClient();
    const payload: Record<string, any> = {
      status,
      admin_notes: sanitizeText(adminNotes, 500) || (status === 'APPROVED' ? 'Approved by Admin' : 'Rejected by Admin'),
      updated_at: new Date().toISOString(),
    };
    if (assignedTechId) {
      payload.assigned_inspector_id = sanitizeString(assignedTechId, 50);
    }

    const { error } = await supabase
      .from('inspector_registrations')
      .update(payload)
      .eq('id', id);

    if (error) {
      return safeErrorResponse(error, 'Failed to update registration status.', {
        status: 500,
        logPrefix: 'API/inspector/register',
      });
    }

    // When approved, promote user profile and auth metadata to INSPECTOR
    if (status === 'APPROVED' && assignedTechId) {
      try {
        const { data: reg } = await supabase
          .from('inspector_registrations')
          .select('user_id, email, full_name, phone, city')
          .eq('id', id)
          .maybeSingle();

        if (reg?.user_id) {
          await supabase.from('profiles').upsert({
            id: reg.user_id,
            role: 'INSPECTOR',
            email: reg.email,
            name: reg.full_name,
            phone: reg.phone,
            city: reg.city || 'Bengaluru',
            updated_at: new Date().toISOString(),
          });

          await supabase.auth.admin.updateUserById(reg.user_id, {
            user_metadata: {
              role: 'INSPECTOR',
              inspectorId: assignedTechId,
            },
          });
        }
      } catch (promoteErr) {
        console.warn('[API/inspector/register] Promotion notice:', promoteErr);
      }
    }

    // 4. Audit Log Approval/Rejection
    await logAuditEvent({
      eventType: status === 'APPROVED' ? 'INSPECTOR_APPROVED' : 'INSPECTOR_REJECTED',
      userId: authCheck.user.id,
      userRole: authCheck.user.role,
      resourceType: 'inspector_registrations',
      resourceId: id,
      ipAddress: getClientIP(request),
      details: { status, assignedTechId },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    return safeErrorResponse(err, 'Server error updating registration.', {
      status: 500,
      logPrefix: 'API/inspector/register',
    });
  }
}
