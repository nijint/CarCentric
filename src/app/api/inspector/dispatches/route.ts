import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

// GET inspection orders assigned to an inspector (bypasses RLS issues)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const inspectorId = searchParams.get('inspectorId');
    const techId = searchParams.get('techId');

    if (!inspectorId && !techId) {
      return NextResponse.json(
        { success: false, error: 'inspectorId or techId is required' },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    const isUuid = (val: string) =>
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

    let targetUuid: string | null = null;
    if (inspectorId && isUuid(inspectorId)) {
      targetUuid = inspectorId;
    } else if (techId && isUuid(techId)) {
      targetUuid = techId;
    } else if (techId || inspectorId) {
      // Lookup profile UUID from inspector_registrations or inspector_details
      const searchCode = techId || inspectorId;
      const { data: reg } = await supabase
        .from('inspector_registrations')
        .select('user_id')
        .eq('assigned_inspector_id', searchCode)
        .maybeSingle();

      if (reg?.user_id && isUuid(reg.user_id)) {
        targetUuid = reg.user_id;
      } else {
        const { data: detail } = await supabase
          .from('inspector_details')
          .select('profile_id')
          .eq('inspector_id', searchCode)
          .maybeSingle();
        if (detail?.profile_id && isUuid(detail.profile_id)) {
          targetUuid = detail.profile_id;
        }
      }
    }

    if (!targetUuid) {
      return NextResponse.json({
        success: true,
        dispatches: [],
      });
    }

    // Query orders where inspector_id matches the inspector's profile UUID
    const { data, error } = await supabase
      .from('inspection_orders')
      .select('*')
      .eq('inspector_id', targetUuid)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[API/inspector/dispatches] Supabase query error:', error);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      dispatches: data || [],
    });
  } catch (err: any) {
    console.error('[API/inspector/dispatches] Unexpected error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Server error loading dispatches' },
      { status: 500 }
    );
  }
}
