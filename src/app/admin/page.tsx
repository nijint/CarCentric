'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth, InspectorRegistration } from '@/context/AuthContext';

interface DbOrder {
  id: string;
  orderNo: string;
  vehicleName: string;
  regNo: string;
  city: string;
  locationPin: string;
  clientPhone: string;
  inspectorName: string;
  inspectorCity?: string;
  inspectorId: string;
  isSameLocation?: boolean;
  tier: string;
  price: number;
  status: 'BOOKED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  date: string;
}

interface DbProfile {
  id: string;
  name: string;
  phone: string;
  email: string;
  role: string;
  city: string;
  created_at: string;
}

export default function AdminPortalPage() {
  const router = useRouter();
  const {
    user,
    loading: authLoading,
    getInspectorRegistrations,
    updateRegistrationStatus,
    signOut,
  } = useAuth();

  const isAdmin = user?.role === 'admin';

  // Strict role guard: non-admin users must be redirected
  useEffect(() => {
    if (!authLoading && user) {
      if (user.role === 'buyer') {
        router.replace('/dashboard');
      } else if (user.role === 'inspector') {
        router.replace('/inspector-portal');
      }
    } else if (!authLoading && !user) {
      router.replace('/admin/login');
    }
  }, [user, authLoading, router]);

  // Active Admin Tab
  const [activeTab, setActiveTab] = useState<'registrations' | 'orders' | 'users' | 'supabase'>('registrations');

  // State
  const [registrations, setRegistrations] = useState<InspectorRegistration[]>([]);
  const [regFilter, setRegFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [dispatchMessage, setDispatchMessage] = useState<string | null>(null);

  const [orders, setOrders] = useState<DbOrder[]>([]);
  const [orderFilter, setOrderFilter] = useState<string>('ALL');

  const [profiles, setProfiles] = useState<DbProfile[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // Load real data directly via Admin API (bypasses client-side RLS)
  useEffect(() => {
    async function loadData() {
      setLoadingData(true);

      try {
        // 1. Registrations
        const regs = await getInspectorRegistrations();
        setRegistrations(regs);

        // 2. Profiles via Admin API
        let profList: DbProfile[] = [];
        const usersRes = await fetch('/api/admin/users');
        if (usersRes.ok) {
          const usersJson = await usersRes.json();
          if (usersJson.success && Array.isArray(usersJson.profiles)) {
            profList = usersJson.profiles;
            setProfiles(profList);
          }
        }

        // 3. Orders via Admin API
        const ordersRes = await fetch('/api/admin/orders');
        if (ordersRes.ok) {
          const ordersJson = await ordersRes.json();
          if (ordersJson.success && Array.isArray(ordersJson.orders)) {
            const formattedOrders: DbOrder[] = ordersJson.orders.map((o: any) => {
              const matchedProf = profList.find((p) => p.id === o.inspector_id);
              const matchedReg = regs.find(
                (r) => (r.userId && r.userId === o.inspector_id) || r.assignedInspectorId === o.inspector_id || r.id === o.inspector_id
              );
              const name = matchedProf?.name || matchedReg?.fullName || (o.inspector_id ? 'Assigned' : 'Unassigned');
              const inspCity = matchedProf?.city || matchedReg?.city || '';
              const isSame = Boolean(
                o.city &&
                inspCity &&
                (o.city.toLowerCase().trim() === inspCity.toLowerCase().trim() ||
                  (o.city.toLowerCase().includes('bengaluru') && inspCity.toLowerCase().includes('bengaluru')) ||
                  (o.city.toLowerCase().includes('delhi') && inspCity.toLowerCase().includes('delhi')))
              );

              return {
                id: o.id,
                orderNo: o.order_no,
                vehicleName: o.vehicle_name,
                regNo: o.reg_no,
                city: o.city,
                locationPin: o.location_pin,
                clientPhone: o.seller_phone || 'N/A',
                inspectorName: name,
                inspectorCity: inspCity,
                inspectorId: o.inspector_id || 'NONE',
                isSameLocation: isSame,
                tier: o.tier,
                price: o.price,
                status: o.status,
                date: new Date(o.created_at).toLocaleDateString(),
              };
            });
            setOrders(formattedOrders);
          }
        }
      } catch (err) {
        console.warn('Error fetching Supabase admin data:', err);
      } finally {
        setLoadingData(false);
      }
    }

    if (isAdmin) {
      loadData();
    }
  }, [isAdmin, getInspectorRegistrations]);

  if (!isAdmin) {
    return (
      <div className="w-full min-h-[calc(100vh-5rem)] flex flex-col items-center justify-center p-6 text-center">
        <span className="material-symbols-outlined text-amber-800 text-[48px] animate-spin mb-4">sync</span>
        <h2 className="text-xl font-bold text-on-surface">Restricted Operations Console</h2>
        <p className="text-sm text-on-surface-variant mt-2">Checking administrator permissions and routing...</p>
      </div>
    );
  }

  const handleApprove = async (regId: string) => {
    setActionLoading(regId);
    const assignedTechId = `TECH-${Math.floor(2000 + Math.random() * 7000)}`;
    const success = await updateRegistrationStatus(regId, 'APPROVED', 'Verified by Operations Admin', assignedTechId);
    if (success) {
      const refreshed = await getInspectorRegistrations();
      setRegistrations(refreshed);
    }
    setActionLoading(null);
  };

  const handleReject = async (regId: string) => {
    setActionLoading(regId);
    const success = await updateRegistrationStatus(regId, 'REJECTED', 'Application rejected by Operations Admin');
    if (success) {
      const refreshed = await getInspectorRegistrations();
      setRegistrations(refreshed);
    }
    setActionLoading(null);
  };

  const handleUpdateOrderStatus = async (orderId: string, newStatus: DbOrder['status']) => {
    setOrders((prev) =>
      prev.map((ord) => (ord.id === orderId ? { ...ord, status: newStatus } : ord))
    );
    try {
      await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: orderId, status: newStatus }),
      });
    } catch (err) {
      console.error('Failed to update order status via admin API:', err);
    }
  };

  const handleAssignInspector = async (orderId: string, inspectorId: string) => {
    const selectedInsp =
      registrations.find(
        (r) => r.assignedInspectorId === inspectorId || r.id === inspectorId
      ) || profiles.find((p) => p.id === inspectorId);

    const inspName = selectedInsp
      ? ((selectedInsp as any).fullName || (selectedInsp as any).name || 'Assigned')
      : inspectorId
      ? 'Assigned'
      : 'Unassigned';

    const inspCity = (selectedInsp as any)?.city || '';

    setOrders((prev) =>
      prev.map((ord) => {
        if (ord.id !== orderId) return ord;
        const isSame = Boolean(
          ord.city &&
          inspCity &&
          (ord.city.toLowerCase().trim() === inspCity.toLowerCase().trim() ||
            (ord.city.toLowerCase().includes('bengaluru') && inspCity.toLowerCase().includes('bengaluru')) ||
            (ord.city.toLowerCase().includes('delhi') && inspCity.toLowerCase().includes('delhi')))
        );
        return {
          ...ord,
          inspectorId: inspectorId || 'NONE',
          inspectorName: inspName,
          inspectorCity: inspCity,
          isSameLocation: isSame,
        };
      })
    );

    try {
      await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: orderId, inspectorId: inspectorId || null }),
      });
    } catch (err) {
      console.error('Failed to assign inspector via admin API:', err);
    }
  };

  const handleTriggerAutoDispatch = async () => {
    setActionLoading('auto-dispatch');
    setDispatchMessage(null);
    try {
      const res = await fetch('/api/admin/orders/auto-assign', {
        method: 'POST',
      });
      const json = await res.json();
      if (json.success) {
        setDispatchMessage(json.message || `Auto-dispatched ${json.assignedCount} unassigned orders.`);
        // Refresh orders
        const ordersRes = await fetch('/api/admin/orders');
        if (ordersRes.ok) {
          const ordersJson = await ordersRes.json();
          if (ordersJson.success && Array.isArray(ordersJson.orders)) {
            const formatted: DbOrder[] = ordersJson.orders.map((o: any) => {
              const matchedProf = profiles.find((p) => p.id === o.inspector_id);
              const matchedReg = registrations.find(
                (r) => (r.userId && r.userId === o.inspector_id) || r.assignedInspectorId === o.inspector_id || r.id === o.inspector_id
              );
              const name = matchedProf?.name || matchedReg?.fullName || (o.inspector_id ? 'Assigned' : 'Unassigned');
              const city = matchedProf?.city || matchedReg?.city || '';
              const isSame = Boolean(
                o.city &&
                city &&
                (o.city.toLowerCase().trim() === city.toLowerCase().trim() ||
                  (o.city.toLowerCase().includes('bengaluru') && city.toLowerCase().includes('bengaluru')) ||
                  (o.city.toLowerCase().includes('delhi') && city.toLowerCase().includes('delhi')))
              );
              return {
                id: o.id,
                orderNo: o.order_no,
                vehicleName: o.vehicle_name,
                regNo: o.reg_no,
                city: o.city,
                locationPin: o.location_pin,
                clientPhone: o.seller_phone || 'N/A',
                inspectorName: name,
                inspectorCity: city,
                inspectorId: o.inspector_id || 'NONE',
                isSameLocation: isSame,
                tier: o.tier,
                price: o.price,
                status: o.status,
                date: new Date(o.created_at).toLocaleDateString(),
              };
            });
            setOrders(formatted);
          }
        }
      } else {
        setDispatchMessage(json.error || 'Failed to auto-dispatch orders.');
      }
    } catch (err: any) {
      setDispatchMessage('Failed to trigger automated dispatch.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteOrder = async (orderId: string, orderNo: string, vehicleName: string) => {
    if (!confirm(`Are you sure you want to permanently delete order ${orderNo} (${vehicleName}) from the database?`)) {
      return;
    }

    try {
      const res = await fetch('/api/orders/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId }),
      });

      const json = await res.json();
      if (json.success) {
        setOrders((prev) => prev.filter((o) => o.id !== orderId));
        setDispatchMessage(`Order ${orderNo} (${vehicleName}) deleted successfully.`);
      } else {
        setDispatchMessage(json.error ? `Error deleting order: ${json.error}` : 'Failed to delete order.');
      }
    } catch {
      setDispatchMessage('Network error occurred while attempting to delete order.');
    }
  };

  const handleSignOut = async () => {
    await signOut();
    router.push('/admin/login');
  };

  // While checking auth session
  if (authLoading) {
    return (
      <div className="w-full min-h-[calc(100vh-5rem)] bg-surface py-space-2xl px-gutter-desktop flex items-center justify-center font-label-mono-sm text-xs text-on-surface-variant flex-col gap-2">
        <span className="material-symbols-outlined text-amber-800 text-[28px] animate-spin">sync</span>
        <span>Validating Administrative Credentials...</span>
      </div>
    );
  }

  // If user is not logged in as Admin, show Access Guard
  if (!isAdmin) {
    return (
      <div className="w-full min-h-[calc(100vh-5rem)] bg-surface py-space-2xl px-gutter-desktop flex items-center justify-center">
        <div className="max-w-md w-full bg-surface-container-lowest rounded-2xl border border-amber-300 shadow-2xl p-space-xl flex flex-col items-center text-center gap-space-md">
          <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center">
            <span className="material-symbols-outlined text-[36px]">shield_person</span>
          </div>

          <div className="flex flex-col gap-1">
            <span className="font-label-mono-sm text-xs font-bold text-amber-800 uppercase tracking-widest">
              RESTRICTED OPERATIONS AREA
            </span>
            <h1 className="font-headline-md text-2xl font-bold text-on-surface">
              Administrative Access Required
            </h1>
            <p className="font-body-sm text-xs text-on-surface-variant">
              This area requires an authenticated administrator session. You are currently logged in as{' '}
              <strong>{user ? `${user.name} (${user.role})` : 'Unauthenticated Guest'}</strong>.
            </p>
          </div>

          <div className="w-full flex flex-col gap-2 pt-2">
            <Link
              href="/admin/login"
              className="w-full py-3 bg-amber-800 hover:bg-amber-900 text-white font-headline-sm text-xs font-bold rounded-lg transition-colors shadow-md text-center flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">login</span>
              <span>Sign In with Administrator Credentials</span>
            </Link>

            <Link
              href="/"
              className="text-xs font-label-mono-sm text-on-surface-variant hover:text-primary transition-colors mt-2"
            >
              ← Return to CarCentric Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const filteredRegistrations = registrations.filter((r) => {
    if (regFilter === 'ALL') return true;
    return r.status === regFilter;
  });

  const pendingCount = registrations.filter((r) => r.status === 'PENDING').length;
  const approvedCount = registrations.filter((r) => r.status === 'APPROVED').length;

  return (
    <div className="w-full min-h-screen bg-surface py-space-xl px-gutter-desktop">
      <div className="max-w-7xl mx-auto flex flex-col gap-space-lg">
        
        {/* Admin Top Bar */}
        <div className="bg-surface-container-lowest rounded-2xl border border-amber-300 shadow-md p-space-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-space-md">
          <div className="flex items-center gap-space-md">
            <div className="w-12 h-12 rounded-xl bg-amber-800 text-white flex items-center justify-center font-bold shadow-sm">
              <span className="material-symbols-outlined text-[26px]">admin_panel_settings</span>
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <h1 className="font-headline-md text-xl font-bold text-on-surface">
                  CarCentric Operations Hub
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-label-mono-sm font-bold bg-amber-100 text-amber-900 border border-amber-300">
                  ENTERPRISE OPS ACTIVE
                </span>
              </div>
              <span className="font-body-sm text-xs text-on-surface-variant">
                Authenticated Admin: <strong>{user?.name || user?.email}</strong> • {user?.email}
              </span>
            </div>
          </div>

          <button
            onClick={handleSignOut}
            className="px-4 py-2 bg-rose-50 text-rose-700 hover:bg-rose-100 font-label-mono-sm text-xs font-bold rounded-lg transition-colors border border-rose-200 flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[16px]">logout</span>
            <span>Sign Out</span>
          </button>
        </div>

        {/* Platform KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-space-md">
          <div className="bg-surface-container-lowest p-space-md rounded-2xl border border-outline-variant/40 shadow-xs flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs font-label-mono-sm text-on-surface-variant">
              <span>CERTIFIED INSPECTORS</span>
              <span className="material-symbols-outlined text-primary text-[18px]">engineering</span>
            </div>
            <div className="font-headline-md text-2xl font-bold text-on-surface">
              {approvedCount} Active
            </div>
            <span className="font-body-sm text-[11px] text-emerald-700 font-medium flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              Active Diagnostic Specialists
            </span>
          </div>

          <div className="bg-surface-container-lowest p-space-md rounded-2xl border border-outline-variant/40 shadow-xs flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs font-label-mono-sm text-on-surface-variant">
              <span>PENDING APPLICANTS</span>
              <span className="material-symbols-outlined text-amber-600 text-[18px]">pending_actions</span>
            </div>
            <div className="font-headline-md text-2xl font-bold text-amber-700">
              {pendingCount} Awaiting Review
            </div>
            <span className="font-body-sm text-[11px] text-on-surface-variant">
              Credential Verification Queue
            </span>
          </div>

          <div className="bg-surface-container-lowest p-space-md rounded-2xl border border-outline-variant/40 shadow-xs flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs font-label-mono-sm text-on-surface-variant">
              <span>TOTAL BOOKINGS</span>
              <span className="material-symbols-outlined text-primary text-[18px]">assignment</span>
            </div>
            <div className="font-headline-md text-2xl font-bold text-on-surface">
              {orders.length} Orders
            </div>
            <span className="font-body-sm text-[11px] text-emerald-700 font-medium">
              City Hub Dispatches
            </span>
          </div>

          <div className="bg-surface-container-lowest p-space-md rounded-2xl border border-outline-variant/40 shadow-xs flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs font-label-mono-sm text-on-surface-variant">
              <span>REGISTERED USERS</span>
              <span className="material-symbols-outlined text-primary text-[18px]">group</span>
            </div>
            <div className="font-headline-md text-2xl font-bold text-on-surface">
              {profiles.length} Profiles
            </div>
            <span className="font-body-sm text-[11px] text-on-surface-variant">
              Verified Platform Accounts
            </span>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-outline-variant/30 font-label-mono-sm text-xs gap-2">
          <button
            onClick={() => setActiveTab('registrations')}
            className={`py-3 px-4 font-bold flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'registrations'
                ? 'border-amber-800 text-amber-900 bg-amber-50/50 rounded-t-lg'
                : 'border-transparent text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">badge</span>
            <span>Inspector Applications</span>
            {pendingCount > 0 && (
              <span className="px-1.5 py-0.2 bg-amber-600 text-white rounded-full text-[10px] font-bold">
                {pendingCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('orders')}
            className={`py-3 px-4 font-bold flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'orders'
                ? 'border-amber-800 text-amber-900 bg-amber-50/50 rounded-t-lg'
                : 'border-transparent text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">directions_car</span>
            <span>Inspection Bookings</span>
          </button>

          <button
            onClick={() => setActiveTab('users')}
            className={`py-3 px-4 font-bold flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'users'
                ? 'border-amber-800 text-amber-900 bg-amber-50/50 rounded-t-lg'
                : 'border-transparent text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">group</span>
            <span>User Profiles ({profiles.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('supabase')}
            className={`py-3 px-4 font-bold flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'supabase'
                ? 'border-amber-800 text-amber-900 bg-amber-50/50 rounded-t-lg'
                : 'border-transparent text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">database</span>
            <span>System Infrastructure</span>
          </button>
        </div>

        {/* TAB 1: Inspector Registrations Queue */}
        {activeTab === 'registrations' && (
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 shadow-xl overflow-hidden p-space-lg flex flex-col gap-space-md">
            
            {/* Filter Bar */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-space-sm border-b border-outline-variant/20 pb-space-sm">
              <div className="flex flex-col">
                <h2 className="font-headline-sm text-base font-bold text-on-surface">
                  Field Technician Registration Applications
                </h2>
                <span className="font-body-sm text-xs text-on-surface-variant">
                  Review applicant credentials and technical certification.
                </span>
              </div>

              <div className="flex items-center gap-1.5 bg-surface-container-low p-1 rounded-lg text-xs font-label-mono-sm">
                {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((status) => (
                  <button
                    key={status}
                    onClick={() => setRegFilter(status)}
                    className={`px-3 py-1 rounded-md font-bold transition-all ${
                      regFilter === status
                        ? 'bg-surface-container-lowest text-on-surface shadow-xs'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {/* List or Empty State */}
            {filteredRegistrations.length === 0 ? (
              <div className="py-16 text-center flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant">
                  <span className="material-symbols-outlined text-[24px]">badge</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-headline-sm text-sm font-bold text-on-surface">
                    No applications with status: {regFilter}
                  </span>
                  <span className="text-xs text-on-surface-variant font-body-sm">
                    New mechanic applications submitted via <Link href="/inspector/register" className="text-primary underline">/inspector/register</Link> will show up here.
                  </span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-space-md">
                {filteredRegistrations.map((reg) => (
                  <div
                    key={reg.id}
                    className="p-space-md bg-surface-container-low/40 rounded-xl border border-outline-variant/30 flex flex-col gap-space-sm hover:border-amber-400/60 transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-outline-variant/20 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-headline-sm text-base font-bold text-on-surface">
                          {reg.fullName}
                        </span>
                        <span className="font-label-mono-sm text-xs text-on-surface-variant">
                          ({reg.city} • {reg.expYears} Yrs Exp)
                        </span>
                        {reg.assignedInspectorId && (
                          <span className="px-2 py-0.5 rounded text-[11px] font-label-mono-sm font-bold bg-primary/10 text-primary border border-primary/20">
                            {reg.assignedInspectorId}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-label-mono-sm font-bold border ${
                            reg.status === 'APPROVED'
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                              : reg.status === 'PENDING'
                              ? 'bg-amber-100 text-amber-900 border-amber-300'
                              : 'bg-rose-100 text-rose-800 border-rose-300'
                          }`}
                        >
                          {reg.status}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-body-sm">
                      <div className="flex flex-col gap-1">
                        <span className="font-label-mono-sm text-[10px] text-on-surface-variant uppercase font-bold">
                          Contact &amp; Identity Info
                        </span>
                        <span className="font-medium text-on-surface">📱 +91 {reg.phone}</span>
                        <span className="text-on-surface-variant">✉️ {reg.email}</span>
                        {reg.licenseNo && (
                          <span className="text-on-surface-variant font-mono">
                            🪪 {reg.govIdType}: {reg.licenseNo}
                          </span>
                        )}
                        {reg.aadhaarVerified && (
                          <div className="flex items-center gap-1.5 px-2 py-1 bg-emerald-50 text-emerald-800 rounded-md border border-emerald-200 mt-1">
                            <span className="material-symbols-outlined text-[15px] text-emerald-700">verified_user</span>
                            <span className="font-label-mono-sm text-[10px] font-bold">
                              UIDAI Aadhaar Verified ({reg.aadhaarRef || 'e-KYC'})
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col gap-1 md:col-span-2">
                        <span className="font-label-mono-sm text-[10px] text-on-surface-variant uppercase font-bold">
                          OEM Background &amp; Certifications
                        </span>
                        <p className="text-on-surface font-medium">
                          {reg.oemExperience || 'Experienced multi-brand workshop technician.'}
                        </p>
                        {reg.certifications && (
                          <span className="text-primary text-[11px] font-semibold">
                            🏆 {reg.certifications}
                          </span>
                        )}
                        {reg.certificationPdfName && (
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <span className="px-2 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-800 font-label-mono-sm text-[11px] font-bold flex items-center gap-1">
                              <span className="material-symbols-outlined text-[14px]">picture_as_pdf</span>
                              <span>{reg.certificationPdfName}</span>
                            </span>
                            {reg.certificationPdfData && (
                              <a
                                href={reg.certificationPdfData}
                                download={reg.certificationPdfName}
                                target="_blank"
                                rel="noreferrer"
                                className="px-2.5 py-0.5 rounded bg-primary-container text-on-primary-container hover:bg-primary font-label-mono-sm text-[11px] font-bold transition-colors flex items-center gap-1 shadow-xs"
                              >
                                <span className="material-symbols-outlined text-[13px]">download</span>
                                <span>Download PDF</span>
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {reg.toolsOwned && reg.toolsOwned.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="font-label-mono-sm text-[10px] text-on-surface-variant uppercase font-bold mr-1">
                          Diagnostic Tools:
                        </span>
                        {reg.toolsOwned.map((tool) => (
                          <span
                            key={tool}
                            className="px-2 py-0.5 bg-surface-container rounded-md font-label-mono-sm text-[10px] text-on-surface-variant border border-outline-variant/30"
                          >
                            ✓ {tool}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center justify-between pt-2 border-t border-outline-variant/20">
                      <span className="font-label-mono-sm text-[11px] text-on-surface-variant font-mono">
                        ID: {reg.id}
                      </span>

                      <div className="flex items-center gap-2">
                        {reg.status !== 'APPROVED' && (
                          <button
                            onClick={() => handleApprove(reg.id)}
                            disabled={actionLoading === reg.id}
                            className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-headline-sm text-xs font-bold rounded-lg transition-colors shadow-xs flex items-center gap-1 disabled:opacity-50"
                          >
                            <span className="material-symbols-outlined text-[15px]">check_circle</span>
                            <span>Approve &amp; Assign Tech ID</span>
                          </button>
                        )}

                        {reg.status !== 'REJECTED' && (
                          <button
                            onClick={() => handleReject(reg.id)}
                            disabled={actionLoading === reg.id}
                            className="px-3 py-1.5 bg-surface-container text-rose-700 hover:bg-rose-100 font-headline-sm text-xs font-bold rounded-lg transition-colors border border-outline-variant/30 flex items-center gap-1 disabled:opacity-50"
                          >
                            <span className="material-symbols-outlined text-[15px]">cancel</span>
                            <span>Reject</span>
                          </button>
                        )}
                      </div>
                    </div>

                  </div>
                ))}
              </div>
            )}

          </div>
        )}

        {/* TAB 2: Orders & Dispatches */}
        {activeTab === 'orders' && (
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 shadow-xl overflow-hidden p-space-lg flex flex-col gap-space-md">
            
            {/* Territory Claim Pool & Fallback Dispatch Banner */}
            {(() => {
              const unclaimedCount = orders.filter((o) => o.inspectorId === 'NONE' || o.inspectorName === 'Unassigned').length;
              return (
                <div
                  className={`border rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transition-all ${
                    unclaimedCount > 0 ? 'bg-amber-500/10 border-amber-500/30' : 'bg-primary/5 border-primary/20'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        unclaimedCount > 0 ? 'bg-amber-500/20 text-amber-700' : 'bg-primary/10 text-primary'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[24px]">
                        {unclaimedCount > 0 ? 'notification_important' : 'hub'}
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <strong className="font-headline-sm text-sm text-on-surface font-bold">
                          Territory Claim Pool &amp; Fallback Dispatch
                        </strong>
                        {unclaimedCount > 0 ? (
                          <span className="px-2 py-0.5 rounded-full bg-amber-200 text-amber-950 text-[10px] font-mono font-bold flex items-center gap-1 animate-pulse">
                            {unclaimedCount} UNCLAIMED IN POOL
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold flex items-center gap-1">
                            ALL DISPATCHES CLAIMED
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-on-surface-variant font-body-sm">
                        {unclaimedCount > 0
                          ? `${unclaimedCount} order(s) currently awaiting claim by local technicians. If unclaimed, trigger the auto-dispatch fallback or assign directly below.`
                          : 'Local technicians claim open orders in their city. Operations fallback assignment is available on standby.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 w-full md:w-auto justify-end">
                    <button
                      onClick={handleTriggerAutoDispatch}
                      disabled={actionLoading === 'auto-dispatch' || unclaimedCount === 0}
                      className="px-3.5 py-2 bg-primary text-on-primary hover:bg-primary/90 text-xs font-headline-sm font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-xs whitespace-nowrap disabled:opacity-50"
                      title="Auto-dispatch unassigned orders to lead specialists in their territory"
                    >
                      <span className="material-symbols-outlined text-[16px]">
                        {actionLoading === 'auto-dispatch' ? 'sync' : 'autorenew'}
                      </span>
                      <span>{actionLoading === 'auto-dispatch' ? 'Routing Orders...' : 'Auto-Assign Fallback'}</span>
                    </button>
                  </div>
                </div>
              );
            })()}

            {dispatchMessage && (
              <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-lg text-emerald-900 text-xs font-body-sm flex items-center justify-between">
                <span>{dispatchMessage}</span>
                <button onClick={() => setDispatchMessage(null)} className="font-bold text-emerald-700">✕</button>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-space-sm border-b border-outline-variant/20 pb-space-sm">
              <div className="flex flex-col">
                <h2 className="font-headline-sm text-base font-bold text-on-surface">
                  Live Dispatch Command Center
                </h2>
                <span className="font-body-sm text-xs text-on-surface-variant">
                  Real-time booking requests and field diagnostic dispatches.
                </span>
              </div>

              <div className="flex items-center gap-1.5 bg-surface-container-low p-1 rounded-lg text-xs font-label-mono-sm">
                {['ALL', 'BOOKED', 'IN_PROGRESS', 'COMPLETED'].map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setOrderFilter(filter)}
                    className={`px-3 py-1 rounded-md font-bold transition-all ${
                      orderFilter === filter
                        ? 'bg-surface-container-lowest text-on-surface shadow-xs'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>

            {orders.length === 0 ? (
              <div className="py-16 text-center flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant">
                  <span className="material-symbols-outlined text-[24px]">directions_car</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-headline-sm text-sm font-bold text-on-surface">
                    No inspection orders recorded yet
                  </span>
                  <span className="text-xs text-on-surface-variant font-body-sm">
                    Customer orders placed through the booking portal will stream here instantly.
                  </span>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-body-sm">
                  <thead>
                    <tr className="border-b border-outline-variant/30 font-label-mono-sm text-[11px] text-on-surface-variant uppercase">
                      <th className="py-3 px-3">Order No</th>
                      <th className="py-3 px-3">Target Vehicle</th>
                      <th className="py-3 px-3">City &amp; Location</th>
                      <th className="py-3 px-3">Seller Contact</th>
                      <th className="py-3 px-3">Inspector Status</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3 text-right">Update</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/20">
                    {orders
                      .filter((o) => orderFilter === 'ALL' || o.status === orderFilter)
                      .map((ord) => (
                        <tr key={ord.id} className="hover:bg-surface-container-low/40 transition-colors">
                          <td className="py-3 px-3 font-mono font-bold text-primary">
                            <Link
                              href={`/dossier?id=${ord.id}`}
                              className="hover:underline flex items-center gap-1 text-primary"
                              title="Inspect Full Booking Dossier"
                            >
                              <span>{ord.orderNo}</span>
                              <span className="material-symbols-outlined text-[13px]">open_in_new</span>
                            </Link>
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex flex-col">
                              <span className="font-bold text-on-surface">{ord.vehicleName}</span>
                              <span className="font-mono text-[10px] text-on-surface-variant">{ord.regNo}</span>
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex flex-col">
                              <span className="font-semibold text-on-surface">{ord.city}</span>
                              <span className="text-[11px] text-on-surface-variant">{ord.locationPin}</span>
                            </div>
                          </td>
                          <td className="py-3 px-3 font-mono text-on-surface">
                            {ord.clientPhone}
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex flex-col gap-1">
                              {ord.inspectorId !== 'NONE' ? (
                                <div className="flex flex-col">
                                  <span className="font-bold text-on-surface text-xs truncate max-w-[170px]">
                                    {ord.inspectorName}
                                  </span>
                                  {ord.isSameLocation ? (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-800 bg-emerald-100 border border-emerald-300 px-1.5 py-0.5 rounded w-fit">
                                      <span className="material-symbols-outlined text-[12px]">verified</span>
                                      <span>Same City ({ord.city})</span>
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-mono text-on-surface-variant">
                                      {ord.inspectorCity ? `${ord.inspectorCity} Specialist` : 'Assigned'}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-900 bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded w-fit">
                                  <span className="material-symbols-outlined text-[12px]">schedule</span>
                                  <span>Standby in {ord.city}</span>
                                </span>
                              )}

                              <select
                                value={ord.inspectorId === 'NONE' ? '' : ord.inspectorId}
                                onChange={(e) => handleAssignInspector(ord.id, e.target.value)}
                                className="bg-surface-container border border-outline-variant/40 rounded px-1.5 py-0.5 text-[10px] font-label-mono-sm text-on-surface-variant focus:outline-none focus:border-primary max-w-[150px] truncate"
                                title="Reassign Inspector (Manual Override)"
                              >
                                <option value="">Select manual override...</option>
                                {registrations
                                  .filter((r) => r.status === 'APPROVED' || r.assignedInspectorId)
                                  .map((reg) => (
                                    <option key={reg.id} value={reg.userId || reg.assignedInspectorId || reg.id}>
                                      {reg.fullName} ({reg.city || 'Tech'})
                                    </option>
                                  ))}
                                {profiles
                                  .filter((p) => p.role === 'INSPECTOR')
                                  .map((prof) => (
                                    <option key={prof.id} value={prof.id}>
                                      {prof.name} ({prof.city || 'Tech'})
                                    </option>
                                  ))}
                              </select>
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-label-mono-sm font-bold uppercase ${
                                ord.status === 'COMPLETED'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : ord.status === 'IN_PROGRESS'
                                  ? 'bg-sky-100 text-sky-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {ord.status}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <Link
                                href={`/dossier?id=${ord.id}`}
                                className="px-2.5 py-1 bg-surface-container hover:bg-surface-container-high rounded text-[11px] font-bold text-on-surface"
                                target="_blank"
                              >
                                Dossier
                              </Link>
                              <Link
                                href={`/field-workspace?orderId=${ord.id}`}
                                className="px-2.5 py-1 bg-primary-container text-on-primary-container hover:bg-primary rounded text-[11px] font-bold"
                                target="_blank"
                              >
                                Tool
                              </Link>
                              <button
                                onClick={() => handleDeleteOrder(ord.id, ord.orderNo, ord.vehicleName)}
                                className="px-2 py-1 bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 rounded text-[11px] font-bold transition-colors"
                                title="Delete Order from Database"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: User Profiles */}
        {activeTab === 'users' && (
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 shadow-xl overflow-hidden p-space-lg flex flex-col gap-space-md">
            <h2 className="font-headline-sm text-base font-bold text-on-surface">
              Registered Platform Accounts ({profiles.length})
            </h2>
            
            {profiles.length === 0 ? (
              <div className="py-12 text-center text-on-surface-variant text-xs font-label-mono-sm">
                No user profiles recorded yet. When users register, their accounts will appear here.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-space-md">
                {profiles.map((p) => (
                  <div
                    key={p.id}
                    className="p-4 bg-surface-container-low rounded-xl border border-outline-variant/30 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className={`font-label-mono-sm text-[10px] font-bold uppercase ${p.role === 'ADMIN' ? 'text-amber-800' : 'text-primary'}`}>
                        {p.role}
                      </span>
                      <span className={`w-2 h-2 rounded-full ${p.role === 'ADMIN' ? 'bg-amber-600' : 'bg-emerald-500'}`}></span>
                    </div>
                    <span className="font-headline-sm text-sm font-bold text-on-surface">
                      {p.name || 'Unnamed User'}
                    </span>
                    <span className="text-xs text-on-surface-variant">✉️ {p.email || 'No email'}</span>
                    {p.phone && <span className="text-xs text-on-surface-variant">📱 +91 {p.phone}</span>}
                    <span className="text-[11px] text-on-surface-variant font-mono">
                      📍 {p.city || 'Bengaluru'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: System Infrastructure */}
        {activeTab === 'supabase' && (
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 shadow-xl overflow-hidden p-space-lg flex flex-col gap-space-md">
            <div className="flex items-center justify-between border-b border-outline-variant/20 pb-space-sm">
              <div className="flex flex-col">
                <h2 className="font-headline-sm text-base font-bold text-on-surface">
                  Enterprise Cloud Infrastructure &amp; Security Telemetry
                </h2>
                <span className="font-body-sm text-xs text-on-surface-variant">
                  High-availability distributed cloud cluster with real-time replication.
                </span>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-label-mono-sm font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                ● High Availability Active
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-label-mono-sm">
              <div className="p-3 bg-surface-container-low rounded-xl border border-outline-variant/30 flex flex-col gap-1">
                <span className="font-bold text-on-surface">✓ Encrypted Session Authentication</span>
                <span className="text-on-surface-variant">
                  256-bit AES token encryption with automated server-side verification.
                </span>
              </div>

              <div className="p-3 bg-surface-container-low rounded-xl border border-outline-variant/30 flex flex-col gap-1">
                <span className="font-bold text-on-surface">✓ Role-Based Access Control (RBAC)</span>
                <span className="text-on-surface-variant">
                  Strict boundary isolation active across Client, Inspector, and Admin scopes.
                </span>
              </div>

              <div className="p-3 bg-surface-container-low rounded-xl border border-outline-variant/30 flex flex-col gap-1">
                <span className="font-bold text-on-surface">✓ Certified Field Specialist Network</span>
                <span className="text-on-surface-variant">
                  {registrations.length} verified technical credentials on file.
                </span>
              </div>

              <div className="p-3 bg-surface-container-low rounded-xl border border-outline-variant/30 flex flex-col gap-1">
                <span className="font-bold text-on-surface">✓ Dispatch Telemetry Engine</span>
                <span className="text-on-surface-variant">
                  Automated geometric matching active across BLR, DEL-NCR, BOM, HYD, PNQ &amp; COK.
                </span>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
