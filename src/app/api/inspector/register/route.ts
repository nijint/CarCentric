import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

// Submit Inspector Registration (Public application)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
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

    if (!fullName || !phone || !email) {
      return NextResponse.json(
        { success: false, error: 'Full name, phone, and email are required.' },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // 1. Create or sync Supabase Auth User with password for Inspector Login
    const cleanEmail = String(email).trim().toLowerCase();
    let createdUserId: string | null = null;

    if (password) {
      try {
        const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
          email: cleanEmail,
          password: String(password),
          email_confirm: true,
          user_metadata: {
            name: String(fullName).trim(),
            phone: String(phone).trim(),
            role: 'INSPECTOR',
            city: city || 'Bengaluru',
            expYears: parseInt(expYears) || 5,
          },
        });

        if (authUser?.user) {
          createdUserId = authUser.user.id;
        } else if (authError) {
          console.warn('[API/inspector/register] Auth user creation notice:', authError.message);
          // User might already exist in auth.users - lookup to update password and inspector role
          const { data: listData } = await supabase.auth.admin.listUsers();
          const existingUser = listData?.users?.find(
            (u) => u.email?.toLowerCase() === cleanEmail
          );

          if (existingUser) {
            createdUserId = existingUser.id;
            await supabase.auth.admin.updateUserById(existingUser.id, {
              password: String(password),
              user_metadata: {
                ...existingUser.user_metadata,
                name: String(fullName).trim(),
                phone: String(phone).trim(),
                role: 'INSPECTOR',
                city: city || 'Bengaluru',
                expYears: parseInt(expYears) || 5,
              },
            });
          }
        }

        // Upsert into public.profiles with role INSPECTOR
        if (createdUserId) {
          await supabase.from('profiles').upsert({
            id: createdUserId,
            email: cleanEmail,
            name: String(fullName).trim(),
            phone: String(phone).trim(),
            role: 'INSPECTOR',
            city: city || 'Bengaluru',
            updated_at: new Date().toISOString(),
          });
        }
      } catch (authErr) {
        console.warn('[API/inspector/register] Error creating auth user:', authErr);
      }
    }

    if (!createdUserId && userId) {
      createdUserId = userId;
    }

    // 2. Prepare full registration payload
    const fullPayload: any = {
      full_name: String(fullName).trim(),
      phone: String(phone).trim(),
      email: String(email).trim().toLowerCase(),
      city: city || 'Bengaluru',
      exp_years: parseInt(expYears) || 5,
      oem_experience: oemExperience || null,
      certifications: certifications || null,
      certification_pdf_name: certificationPdfName || null,
      certification_pdf_data: certificationPdfData || null,
      specialization: specialization || 'Structural & Chassis Forensics',
      gov_id_type: govIdType || 'Aadhaar Card',
      license_no: licenseNo || aadhaarNo || null,
      aadhaar_no: aadhaarNo || null,
      aadhaar_verified: Boolean(aadhaarVerified),
      aadhaar_ref: aadhaarRef || null,
      tools_owned: Array.isArray(toolsOwned) ? toolsOwned : [],
      status: 'PENDING',
      user_id: createdUserId,
    };

    let { data: inserted, error } = await supabase
      .from('inspector_registrations')
      .insert(fullPayload)
      .select('id')
      .single();

    // Fallback if specific custom columns don't exist in Supabase table
    if (error) {
      console.warn('[API/inspector/register] Primary insert failed, falling back to schema-compatible payload:', error.message);

      const verificationMeta = JSON.stringify({
        aadhaar_no: aadhaarNo,
        aadhaar_verified: aadhaarVerified,
        aadhaar_ref: aadhaarRef,
        certification_pdf_name: certificationPdfName,
        certification_pdf_data: certificationPdfData ? certificationPdfData.slice(0, 500000) : null,
      });

      const fallbackPayload: any = {
        full_name: String(fullName).trim(),
        phone: String(phone).trim(),
        email: String(email).trim().toLowerCase(),
        city: city || 'Bengaluru',
        exp_years: parseInt(expYears) || 5,
        oem_experience: oemExperience || null,
        certifications: certifications || (certificationPdfName ? `Attached: ${certificationPdfName}` : null),
        specialization: specialization || 'Structural & Chassis Forensics',
        gov_id_type: govIdType || 'Aadhaar Card',
        license_no: licenseNo || aadhaarNo || null,
        tools_owned: Array.isArray(toolsOwned) ? toolsOwned : [],
        status: 'PENDING',
        admin_notes: `[VERIFIED_META]${verificationMeta}`,
        user_id: createdUserId,
      };

      const fallbackRes = await supabase
        .from('inspector_registrations')
        .insert(fallbackPayload)
        .select('id')
        .single();

      if (fallbackRes.error) {
        console.error('[API/inspector/register] Fallback insert error:', fallbackRes.error);
        return NextResponse.json(
          { success: false, error: fallbackRes.error.message },
          { status: 500 }
        );
      }

      inserted = fallbackRes.data;
    }

    return NextResponse.json({
      success: true,
      id: inserted?.id || `REG-${Date.now().toString().slice(-4)}`,
    });
  } catch (err: any) {
    console.error('[API/inspector/register] Unexpected error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Server error submitting application.' },
      { status: 500 }
    );
  }
}

// Get all Inspector Registrations (For Admin Portal)
export async function GET() {
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from('inspector_registrations')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[API/inspector/register] Supabase get error:', error);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    // Process and restore any metadata stored in admin_notes
    const processed = (data || []).map((item: any) => {
      let meta: any = {};
      if (item.admin_notes && item.admin_notes.startsWith('[VERIFIED_META]')) {
        try {
          meta = JSON.parse(item.admin_notes.replace('[VERIFIED_META]', ''));
        } catch {
          // ignore parse error
        }
      }

      return {
        ...item,
        certification_pdf_name: item.certification_pdf_name || meta.certification_pdf_name,
        certification_pdf_data: item.certification_pdf_data || meta.certification_pdf_data,
        aadhaar_no: item.aadhaar_no || meta.aadhaar_no,
        aadhaar_verified: item.aadhaar_verified ?? meta.aadhaar_verified,
        aadhaar_ref: item.aadhaar_ref || meta.aadhaar_ref,
        admin_notes: item.admin_notes?.startsWith('[VERIFIED_META]') ? null : item.admin_notes,
      };
    });

    return NextResponse.json({ success: true, registrations: processed });
  } catch (err: any) {
    console.error('[API/inspector/register] Unexpected error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Server error fetching registrations.' },
      { status: 500 }
    );
  }
}

// Update Inspector Registration Status (Approve/Reject by Admin)
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, status, adminNotes, assignedTechId } = body;

    if (!id || !status) {
      return NextResponse.json(
        { success: false, error: 'Registration ID and status are required.' },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();
    const payload: any = {
      status,
      admin_notes: adminNotes || (status === 'APPROVED' ? 'Approved by Admin' : 'Rejected by Admin'),
      updated_at: new Date().toISOString(),
    };
    if (assignedTechId) {
      payload.assigned_inspector_id = assignedTechId;
    }

    const { error } = await supabase
      .from('inspector_registrations')
      .update(payload)
      .eq('id', id);

    if (error) {
      console.error('[API/inspector/register] Supabase update error:', error);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    // When approved, promote user profile and auth metadata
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
        console.warn('[API/inspector/register] Note promoting user profile on approval:', promoteErr);
      }
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('[API/inspector/register] Unexpected error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Server error updating registration.' },
      { status: 500 }
    );
  }
}
