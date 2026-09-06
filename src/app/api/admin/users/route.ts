import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

// GET all registered user profiles for Admin Command Center (bypasses RLS)
export async function GET() {
  try {
    const supabase = createAdminClient();

    const { data: profiles, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[API/admin/users] Supabase error:', error);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      profiles: profiles || [],
    });
  } catch (err: any) {
    console.error('[API/admin/users] Unexpected error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Server error loading profiles.' },
      { status: 500 }
    );
  }
}
