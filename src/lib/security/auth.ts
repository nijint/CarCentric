/**
 * Server-side Zero-Trust Authentication and RBAC Verification for CarCentric API routes.
 * Resolves user identity directly from secure SSR cookies and checks server-side profiles.
 */
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export type UserRole = 'CLIENT' | 'INSPECTOR' | 'ADMIN';

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
  name: string;
  phone?: string;
  city?: string;
}

export interface AuthResult {
  authenticated: boolean;
  user?: AuthenticatedUser;
  response?: NextResponse;
}

/**
 * Resolves the authenticated user from the session cookies and fetches their verified profile role
 */
export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  try {
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return null;
    }

    // Verify role in public.profiles table using admin client to ensure accurate server-side truth
    const adminSupabase = createAdminClient();
    const { data: profile } = await adminSupabase
      .from('profiles')
      .select('id, name, email, phone, role, city')
      .eq('id', user.id)
      .maybeSingle();

    const userEmail = (user.email || profile?.email || '').toLowerCase();

    // Determine normalized role
    let role: UserRole = 'CLIENT';
    if (profile?.role === 'ADMIN' || userEmail === 'admin@carcentric.com') {
      role = 'ADMIN';
    } else if (profile?.role === 'INSPECTOR') {
      role = 'INSPECTOR';
    }

    return {
      id: user.id,
      email: userEmail,
      role,
      name: profile?.name || user.user_metadata?.name || 'User',
      phone: profile?.phone || user.user_metadata?.phone,
      city: profile?.city || user.user_metadata?.city,
    };
  } catch (err) {
    console.error('[Security/Auth] Error resolving authenticated user:', err);
    return null;
  }
}

/**
 * Enforces that a request has an authenticated session and matches allowed roles
 */
export async function requireAuth(
  _request: NextRequest,
  allowedRoles?: UserRole[]
): Promise<AuthResult> {
  const user = await getAuthenticatedUser();

  if (!user) {
    return {
      authenticated: false,
      response: NextResponse.json(
        { success: false, error: 'Authentication required. Please sign in.' },
        { status: 401 }
      ),
    };
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return {
      authenticated: false,
      user,
      response: NextResponse.json(
        {
          success: false,
          error: `Access denied. Requires ${allowedRoles.join(' or ')} privileges.`,
        },
        { status: 403 }
      ),
    };
  }

  return {
    authenticated: true,
    user,
  };
}

/**
 * Verifies if user can view or update an order (is client, assigned inspector, or admin)
 */
export function canAccessOrder(
  user: AuthenticatedUser,
  order: { client_id?: string; inspector_id?: string | null }
): boolean {
  if (user.role === 'ADMIN') return true;
  if (order.client_id && order.client_id === user.id) return true;
  if (order.inspector_id && order.inspector_id === user.id) return true;
  return false;
}
