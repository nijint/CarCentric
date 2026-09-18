'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';

export type UserRole = 'buyer' | 'inspector' | 'admin' | null;

export interface UserSession {
  id: string;
  email: string;
  role: UserRole;
  name: string;
  phone: string;
  city?: string;
  // Buyer stats
  activeAuditsCount?: number;
  savedSavings?: string;
  // Inspector stats
  inspectorId?: string;
  expYears?: number;
  earningsThisMonth?: string;
  qcRating?: string;
  // Admin stats
  department?: string;
}

export interface InspectorRegistration {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  city: string;
  expYears: number;
  oemExperience?: string;
  certifications?: string;
  certificationPdfName?: string;
  certificationPdfData?: string;
  specialization?: string;
  govIdType?: string;
  licenseNo?: string;
  aadhaarNo?: string;
  aadhaarVerified?: boolean;
  aadhaarRef?: string;
  toolsOwned?: string[];
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  adminNotes?: string;
  assignedInspectorId?: string;
  userId?: string;
  createdAt: string;
}

interface AuthContextType {
  user: UserSession | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string; role?: UserRole }>;
  signUpClient: (data: { email: string; password: string; name: string; phone: string; city?: string }) => Promise<{ success: boolean; error?: string }>;
  signUpInspector: (data: { email: string; password: string; name: string; phone: string; city: string; expYears: number; oemExperience?: string }) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  submitInspectorRegistration: (data: {
    fullName: string;
    phone: string;
    email: string;
    password?: string;
    city: string;
    expYears: number;
    oemExperience?: string;
    certifications?: string;
    certificationPdfName?: string;
    certificationPdfData?: string;
    specialization?: string;
    govIdType?: string;
    licenseNo?: string;
    aadhaarNo?: string;
    aadhaarVerified?: boolean;
    aadhaarRef?: string;
    toolsOwned?: string[];
  }) => Promise<{ success: boolean; id: string; error?: string }>;
  getInspectorRegistrations: () => Promise<InspectorRegistration[]>;
  updateRegistrationStatus: (id: string, status: 'APPROVED' | 'REJECTED', adminNotes?: string, assignedTechId?: string) => Promise<boolean>;
  
  // Backwards-compatible aliases
  loginAsBuyer: (data: { email?: string; password?: string; name?: string; phone: string }) => Promise<void>;
  loginAsInspector: (data: { email?: string; password?: string; name?: string; phone: string; inspectorId?: string }) => Promise<void>;
  loginAsAdmin: (data?: { email?: string; password?: string; name?: string }) => Promise<void>;
  signupAsBuyer: (data: { name: string; phone: string; email?: string; city?: string; password?: string }) => Promise<void>;
  signupAsInspector: (data: { name: string; phone: string; expYears: number; city: string; oemExp?: string; email?: string; password?: string }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  signIn: async () => ({ success: false }),
  signUpClient: async () => ({ success: false }),
  signUpInspector: async () => ({ success: false }),
  signOut: async () => {},
  submitInspectorRegistration: async () => ({ success: false, id: '' }),
  getInspectorRegistrations: async () => [],
  updateRegistrationStatus: async () => false,
  loginAsBuyer: async () => {},
  loginAsInspector: async () => {},
  loginAsAdmin: async () => {},
  signupAsBuyer: async () => {},
  signupAsInspector: async () => {},
  logout: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  // Helper to fetch user profile from Supabase profiles table
  const fetchProfile = useCallback(async (userId: string, email: string, userMeta: any): Promise<UserSession> => {
    let rawRole = (userMeta?.role || 'CLIENT').toUpperCase();
    let name = userMeta?.name || email.split('@')[0] || 'CarCentric User';
    let phone = userMeta?.phone || '';
    let city = userMeta?.city || 'Bengaluru';

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (profile) {
        rawRole = profile.role || rawRole;
        name = profile.name || name;
        phone = profile.phone || phone;
        city = profile.city || city;
      }
    } catch {
      // Use auth metadata
    }

    const normRole = (rawRole || userMeta?.role || '').toString().toUpperCase();
    let role: UserRole = 'buyer';
    if (normRole === 'ADMIN' || email.toLowerCase() === 'admin@carcentric.com') {
      role = 'admin';
    } else if (normRole === 'INSPECTOR') {
      role = 'inspector';
    }

    return {
      id: userId,
      email,
      role,
      name,
      phone,
      city,
      activeAuditsCount: role === 'buyer' ? 0 : undefined,
      savedSavings: role === 'buyer' ? '₹0' : undefined,
      inspectorId: role === 'inspector' ? userMeta?.inspectorId || 'TECH-8840' : undefined,
      expYears: role === 'inspector' ? Number(userMeta?.expYears || 5) : undefined,
      qcRating: role === 'inspector' ? '5.0 ★' : undefined,
      earningsThisMonth: role === 'inspector' ? '₹0' : undefined,
      department: role === 'admin' ? 'Central Operations & Quality Assurance' : undefined,
    };
  }, [supabase]);

  // Real-time Supabase Auth state listener with JWT
  useEffect(() => {
    let mounted = true;

    async function initAuth() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user && mounted) {
          const profile = await fetchProfile(
            session.user.id,
            session.user.email || '',
            session.user.user_metadata
          );
          if (mounted) setUser(profile);
        }
      } catch (err) {
        console.error('Supabase getSession error:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        const profile = await fetchProfile(
          session.user.id,
          session.user.email || '',
          session.user.user_metadata
        );
        if (mounted) setUser(profile);
      } else {
        if (mounted) setUser(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase, fetchProfile]);

  // Real Supabase Email + Password Sign In (returns JWT session)
  const signIn = async (email: string, password: string): Promise<{ success: boolean; error?: string; role?: UserRole }> => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        // Prevent account enumeration by providing generic credential error message
        return { success: false, error: 'Invalid email or password.' };
      }

      if (data?.user) {
        const profile = await fetchProfile(
          data.user.id,
          data.user.email || '',
          data.user.user_metadata
        );
        setUser(profile);
        return { success: true, role: profile.role };
      }

      return { success: false, error: 'Sign in failed. No session returned.' };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Network error signing in' };
    }
  };

  // Real Supabase Client Sign Up
  const signUpClient = async (data: {
    email: string;
    password: string;
    name: string;
    phone: string;
    city?: string;
  }): Promise<{ success: boolean; error?: string }> => {
    try {
      const { data: authData, error } = await supabase.auth.signUp({
        email: data.email.trim(),
        password: data.password,
        options: {
          data: {
            name: data.name.trim(),
            phone: data.phone.trim(),
            role: 'CLIENT',
            city: data.city || 'Bengaluru',
          },
        },
      });

      if (error) {
        return { success: false, error: error.message };
      }

      if (authData.user) {
        const profile = await fetchProfile(
          authData.user.id,
          authData.user.email || '',
          authData.user.user_metadata
        );
        setUser(profile);
        return { success: true };
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Failed to create buyer account' };
    }
  };

  // Real Supabase Inspector Sign Up
  const signUpInspector = async (data: {
    email: string;
    password: string;
    name: string;
    phone: string;
    city: string;
    expYears: number;
    oemExperience?: string;
  }): Promise<{ success: boolean; error?: string }> => {
    try {
      const { data: authData, error } = await supabase.auth.signUp({
        email: data.email.trim(),
        password: data.password,
        options: {
          data: {
            name: data.name.trim(),
            phone: data.phone.trim(),
            role: 'INSPECTOR',
            city: data.city,
            expYears: data.expYears,
            oemExperience: data.oemExperience,
          },
        },
      });

      if (error) {
        return { success: false, error: error.message };
      }

      // Also record into inspector_registrations
      try {
        await fetch('/api/inspector/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fullName: data.name.trim(),
            phone: data.phone.trim(),
            email: data.email.trim(),
            city: data.city || 'Bengaluru',
            expYears: data.expYears || 3,
            oemExperience: data.oemExperience || '',
            specialization: 'Structural & Chassis Forensics',
            toolsOwned: [],
            userId: authData?.user?.id || null,
          }),
        });
      } catch (regErr) {
        console.warn('Inspector registration record sync error:', regErr);
      }

      if (authData.user) {
        const profile = await fetchProfile(
          authData.user.id,
          authData.user.email || '',
          authData.user.user_metadata
        );
        setUser(profile);
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Failed to create inspector account' };
    }
  };

  // Real Supabase Sign Out
  const signOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.error('SignOut error', err);
    }
    setUser(null);
  };

  // Submit Inspector Registration into public.inspector_registrations table
  const submitInspectorRegistration = async (data: {
    fullName: string;
    phone: string;
    email: string;
    password?: string;
    city: string;
    expYears: number;
    oemExperience?: string;
    certifications?: string;
    certificationPdfName?: string;
    certificationPdfData?: string;
    specialization?: string;
    govIdType?: string;
    licenseNo?: string;
    aadhaarNo?: string;
    aadhaarVerified?: boolean;
    aadhaarRef?: string;
    toolsOwned?: string[];
  }): Promise<{ success: boolean; id: string; error?: string }> => {
    try {
      const { data: session } = await supabase.auth.getSession();
      const userId = session?.session?.user?.id || null;

      const res = await fetch('/api/inspector/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          userId,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        return { success: false, id: '', error: json.error || 'Failed to submit registration' };
      }

      return { success: true, id: json.id };
    } catch (err: any) {
      return { success: false, id: '', error: err?.message || 'Failed to submit registration' };
    }
  };

  // Get live Inspector Registrations from Supabase table
  const getInspectorRegistrations = useCallback(async (): Promise<InspectorRegistration[]> => {
    try {
      const res = await fetch('/api/inspector/register');
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.registrations)) {
          return json.registrations.map((item: any) => ({
            id: item.id,
            fullName: item.full_name,
            phone: item.phone,
            email: item.email,
            city: item.city,
            expYears: item.exp_years,
            oemExperience: item.oem_experience,
            certifications: item.certifications,
            certificationPdfName: item.certification_pdf_name,
            certificationPdfData: item.certification_pdf_data,
            specialization: item.specialization,
            govIdType: item.gov_id_type,
            licenseNo: item.license_no,
            aadhaarNo: item.aadhaar_no,
            aadhaarVerified: item.aadhaar_verified,
            aadhaarRef: item.aadhaar_ref,
            toolsOwned: item.tools_owned,
            status: item.status,
            adminNotes: item.admin_notes,
            assignedInspectorId: item.assigned_inspector_id,
            userId: item.user_id,
            createdAt: item.created_at,
          }));
        }
      }

      // Fallback
      const { data, error } = await supabase
        .from('inspector_registrations')
        .select('*')
        .order('created_at', { ascending: false });

      if (error || !data) return [];

      return data.map((item: any) => ({
        id: item.id,
        fullName: item.full_name,
        phone: item.phone,
        email: item.email,
        city: item.city,
        expYears: item.exp_years,
        oemExperience: item.oem_experience,
        certifications: item.certifications,
        certificationPdfName: item.certification_pdf_name,
        certificationPdfData: item.certification_pdf_data,
        specialization: item.specialization,
        govIdType: item.gov_id_type,
        licenseNo: item.license_no,
        aadhaarNo: item.aadhaar_no,
        aadhaarVerified: item.aadhaar_verified,
        aadhaarRef: item.aadhaar_ref,
        toolsOwned: item.tools_owned,
        status: item.status,
        adminNotes: item.admin_notes,
        assignedInspectorId: item.assigned_inspector_id,
        userId: item.user_id,
        createdAt: item.created_at,
      }));
    } catch {
      return [];
    }
  }, [supabase]);

  // Update Inspector Registration Status (Approve or Reject) in Supabase
  const updateRegistrationStatus = async (
    id: string,
    status: 'APPROVED' | 'REJECTED',
    adminNotes?: string,
    assignedTechId?: string
  ): Promise<boolean> => {
    try {
      const res = await fetch('/api/inspector/register', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          status,
          adminNotes,
          assignedTechId,
        }),
      });

      if (res.ok) {
        const json = await res.json();
        if (json.success) return true;
      }

      // Fallback direct update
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

      return !error;
    } catch {
      return false;
    }
  };

  // Aliases for compatibility
  const loginAsBuyer = async (data: { email?: string; password?: string; name?: string; phone: string }) => {
    if (data.email && data.password) {
      await signIn(data.email, data.password);
    }
  };

  const loginAsInspector = async (data: { email?: string; password?: string; name?: string; phone: string; inspectorId?: string }) => {
    if (data.email && data.password) {
      await signIn(data.email, data.password);
    }
  };

  const loginAsAdmin = async (data?: { email?: string; password?: string; name?: string }) => {
    if (data?.email && data?.password) {
      await signIn(data.email, data.password);
    }
  };

  const signupAsBuyer = async (data: { name: string; phone: string; email?: string; city?: string; password?: string }) => {
    if (data.email && data.password) {
      await signUpClient({
        email: data.email,
        password: data.password,
        name: data.name,
        phone: data.phone,
        city: data.city,
      });
    }
  };

  const signupAsInspector = async (data: { name: string; phone: string; expYears: number; city: string; oemExp?: string; email?: string; password?: string }) => {
    if (data.email && data.password) {
      await signUpInspector({
        email: data.email,
        password: data.password,
        name: data.name,
        phone: data.phone,
        city: data.city,
        expYears: data.expYears,
        oemExperience: data.oemExp,
      });
    }
  };

  const logout = async () => {
    await signOut();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signIn,
        signUpClient,
        signUpInspector,
        signOut,
        submitInspectorRegistration,
        getInspectorRegistrations,
        updateRegistrationStatus,
        loginAsBuyer,
        loginAsInspector,
        loginAsAdmin,
        signupAsBuyer,
        signupAsInspector,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
