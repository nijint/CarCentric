'use client';

import Link from 'next/link';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { createClient } from '@/lib/supabase/client';

interface InspectorDispatch {
  id: string;
  orderNo: string;
  vehicleName: string;
  regNo: string;
  city: string;
  locationPin: string;
  sellerPhone: string;
  tier: string;
  price: number;
  status: string;
  date: string;
}

export default function InspectorPortalPage() {
  const router = useRouter();
  const { user } = useAuth();
  const isInspector = user?.role === 'inspector' || user?.role === 'admin';

  // Strict role guard: Buyers have no business on the inspector portal
  useEffect(() => {
    if (user && user.role === 'buyer') {
      router.replace('/dashboard');
    }
  }, [user, router]);

  const [activeTab, setActiveTab] = useState<'available' | 'assigned'>('available');
  const [dispatches, setDispatches] = useState<InspectorDispatch[]>([]);
  const [availableJobs, setAvailableJobs] = useState<InspectorDispatch[]>([]);
  const [inspectorCity, setInspectorCity] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claimSuccess, setClaimSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setClaimError(null);

    try {
      // Query server API
      const params = new URLSearchParams();
      if (user.id) params.set('inspectorId', user.id);
      if (user.inspectorId) params.set('techId', user.inspectorId);

      const res = await fetch(`/api/inspector/dispatches?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          const mapOrder = (item: any) => ({
            id: item.id,
            orderNo: item.order_no,
            vehicleName: item.vehicle_name,
            regNo: item.reg_no,
            city: item.city,
            locationPin: item.location_pin,
            sellerPhone: item.seller_phone,
            tier: item.tier,
            price: item.price,
            status: item.status,
            date: new Date(item.created_at).toLocaleDateString(),
          });

          const assignedList = Array.isArray(json.dispatches) ? json.dispatches.map(mapOrder) : [];
          const openList = Array.isArray(json.availableJobs) ? json.availableJobs.map(mapOrder) : [];

          setDispatches(assignedList);
          setAvailableJobs(openList);
          if (json.inspectorCity) setInspectorCity(json.inspectorCity);

          // If there are open jobs and no active assigned jobs, default to available tab
          if (openList.length > 0 && assignedList.length === 0) {
            setActiveTab('available');
          } else if (assignedList.length > 0) {
            setActiveTab('assigned');
          }
          return;
        }
      }

      // Direct Supabase fallback
      const supabase = createClient();
      const { data: myData } = await supabase
        .from('inspection_orders')
        .select('*')
        .or(`inspector_id.eq.${user.id},inspector_id.eq.${user.inspectorId || 'NONE'}`)
        .order('created_at', { ascending: false });

      if (myData) {
        setDispatches(
          myData.map((item: any) => ({
            id: item.id,
            orderNo: item.order_no,
            vehicleName: item.vehicle_name,
            regNo: item.reg_no,
            city: item.city,
            locationPin: item.location_pin,
            sellerPhone: item.seller_phone,
            tier: item.tier,
            price: item.price,
            status: item.status,
            date: new Date(item.created_at).toLocaleDateString(),
          }))
        );
      }

      // Query open jobs pool
      const { data: poolData } = await supabase
        .from('inspection_orders')
        .select('*')
        .is('inspector_id', null)
        .eq('status', 'BOOKED')
        .order('created_at', { ascending: false })
        .limit(20);

      if (poolData) {
        setAvailableJobs(
          poolData.map((item: any) => ({
            id: item.id,
            orderNo: item.order_no,
            vehicleName: item.vehicle_name,
            regNo: item.reg_no,
            city: item.city,
            locationPin: item.location_pin,
            sellerPhone: item.seller_phone,
            tier: item.tier,
            price: item.price,
            status: item.status,
            date: new Date(item.created_at).toLocaleDateString(),
          }))
        );
      }
    } catch (err) {
      console.warn('Failed to load inspector data:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle claiming an available inspection from the pool
  const handleClaimOrder = async (orderId: string) => {
    setClaimingId(orderId);
    setClaimError(null);
    setClaimSuccess(null);

    try {
      const res = await fetch('/api/inspector/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId }),
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        setClaimError(json.error || 'Failed to claim order. Another specialist may have claimed it.');
        setClaimingId(null);
        return;
      }

      setClaimSuccess(json.message || 'Inspection claimed successfully!');
      // Refresh dispatches and switch to assigned tab
      await loadData();
      setActiveTab('assigned');
    } catch {
      setClaimError('Network connection issue claiming order. Please retry.');
    } finally {
      setClaimingId(null);
    }
  };

  if (user && user.role === 'buyer') {
    return (
      <div className="w-full min-h-[calc(100vh-5rem)] flex flex-col items-center justify-center p-6 text-center">
        <span className="material-symbols-outlined text-primary text-[48px] animate-spin mb-4">sync</span>
        <h2 className="text-xl font-bold text-on-surface">Redirecting to Your Buyer Dashboard...</h2>
        <p className="text-sm text-on-surface-variant mt-2">Inspector tools are reserved for certified diagnostic technicians.</p>
      </div>
    );
  }

  const territoryCity = inspectorCity || user?.city || 'Bengaluru';

  return (
    <div className="w-full min-h-screen bg-surface py-space-xl px-gutter-desktop">
      <div className="max-w-7xl mx-auto flex flex-col gap-space-lg">
        
        {/* Unauthenticated or Wrong Role Callout */}
        {!isInspector && (
          <div className="bg-amber-50 border border-amber-300 rounded-xl p-space-md flex flex-col md:flex-row items-start md:items-center justify-between gap-space-md">
            <div className="flex items-center gap-space-sm">
              <span className="material-symbols-outlined text-amber-800 text-[28px]">engineering</span>
              <div className="flex flex-col">
                <strong className="font-headline-sm text-sm text-amber-950 font-bold">
                  {user
                    ? `Logged in as ${user.name} (${user.role}). Field dispatches require an Inspector account.`
                    : 'Log in as a Certified Inspector to access assigned dispatches & diagnostic tools.'}
                </strong>
                <span className="font-body-sm text-xs text-amber-800">
                  Inspectors access 210-point field checklists, OBD scanners, and job claim pools.
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/inspector/register"
                className="px-space-md py-2 bg-surface-container text-on-surface font-label-mono-sm text-xs font-bold rounded-lg hover:bg-surface-container-high transition-colors whitespace-nowrap border border-outline-variant/30"
              >
                Apply as Inspector
              </Link>
              <Link
                href="/inspector/login"
                className="px-space-md py-2 bg-amber-800 text-white font-label-mono-sm text-xs font-bold rounded-lg hover:bg-amber-900 transition-colors whitespace-nowrap shadow-xs"
              >
                Log In as Inspector
              </Link>
            </div>
          </div>
        )}

        {/* Global Feedback Notifications */}
        {claimSuccess && (
          <div className="p-3.5 bg-emerald-50 text-emerald-900 border border-emerald-300 rounded-xl flex items-center justify-between gap-2 text-xs font-semibold animate-in fade-in">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-emerald-700 text-[18px]">check_circle</span>
              <span>{claimSuccess}</span>
            </div>
            <button
              onClick={() => setClaimSuccess(null)}
              className="text-emerald-700 hover:text-emerald-900 text-sm font-bold"
            >
              ✕
            </button>
          </div>
        )}

        {claimError && (
          <div className="p-3.5 bg-error-container text-on-error-container border border-error/30 rounded-xl flex items-center justify-between gap-2 text-xs font-semibold animate-in fade-in">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-error text-[18px]">error</span>
              <span>{claimError}</span>
            </div>
            <button
              onClick={() => setClaimError(null)}
              className="text-error hover:opacity-80 text-sm font-bold"
            >
              ✕
            </button>
          </div>
        )}

        {/* Operations Header Banner */}
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-space-lg shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-space-md">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="font-label-mono-sm text-xs font-bold text-primary uppercase tracking-widest">
                INSPECTOR DISPATCH TERMINAL
              </span>
              {user?.inspectorId && (
                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-label-mono-sm text-[10px] font-bold rounded">
                  {user.inspectorId}
                </span>
              )}
            </div>
            <h1 className="font-headline-lg text-2xl md:text-3xl font-bold text-on-surface">
              Inspector Hub — {user?.name || user?.email || 'Field Specialist'}
            </h1>
            <span className="font-body-sm text-xs text-on-surface-variant">
              {territoryCity} Region • Certified Field Diagnostic Station
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadData}
              disabled={loading}
              className="px-3.5 py-2.5 bg-surface-container text-on-surface font-label-mono-sm text-xs font-bold rounded-lg hover:bg-surface-container-high transition-colors flex items-center gap-1.5 border border-outline-variant/30"
              title="Refresh job feeds"
            >
              <span className={`material-symbols-outlined text-[16px] ${loading ? 'animate-spin' : ''}`}>sync</span>
              <span>Refresh</span>
            </button>
            <Link
              href={dispatches.length > 0 ? `/field-workspace?orderId=${dispatches[0].id}` : '/field-workspace'}
              className="px-space-lg py-3 bg-primary-container text-on-primary-container font-headline-sm font-bold text-sm rounded-lg hover:bg-primary transition-colors shadow-md shadow-primary/20 flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">speed</span>
              <span>Open Field Diagnostic Tool</span>
            </Link>
          </div>
        </div>

        {/* Tab Switcher: Available Claim Pool vs. Assigned Dispatches */}
        <div className="flex items-center gap-2 border-b border-outline-variant/30 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('available')}
            className={`px-4 py-2.5 rounded-xl font-headline-sm text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === 'available'
                ? 'bg-primary text-on-primary shadow-md shadow-primary/25'
                : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">add_task</span>
            <span>Available Jobs in {territoryCity}</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                activeTab === 'available'
                  ? 'bg-white/20 text-white'
                  : availableJobs.length > 0
                  ? 'bg-amber-100 text-amber-900 animate-pulse'
                  : 'bg-surface-container text-on-surface-variant'
              }`}
            >
              {availableJobs.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('assigned')}
            className={`px-4 py-2.5 rounded-xl font-headline-sm text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === 'assigned'
                ? 'bg-primary text-on-primary shadow-md shadow-primary/25'
                : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">assignment</span>
            <span>My Active Dispatches</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                activeTab === 'assigned' ? 'bg-white/20 text-white' : 'bg-surface-container text-on-surface-variant'
              }`}
            >
              {dispatches.length}
            </span>
          </button>
        </div>

        {/* ===================================================================== */}
        {/* TAB 1: AVAILABLE CLAIM POOL */}
        {/* ===================================================================== */}
        {activeTab === 'available' && (
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 shadow-xl overflow-hidden p-space-lg flex flex-col gap-space-md">
            <div className="flex items-center justify-between border-b border-outline-variant/20 pb-3">
              <div className="flex flex-col">
                <h2 className="font-headline-sm text-base font-bold text-on-surface flex items-center gap-2">
                  <span>Open Inspection Pool — {territoryCity}</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold">
                    LIVE DISPATCH
                  </span>
                </h2>
                <span className="font-body-sm text-xs text-on-surface-variant">
                  Claim available inspections in your area. First-come, first-served with fair workload limits.
                </span>
              </div>
              <span className="font-label-mono-sm text-xs text-on-surface-variant hidden sm:block">
                Max 1 active job concurrency enforced
              </span>
            </div>

            {loading ? (
              <div className="py-12 text-center text-xs font-label-mono-sm text-on-surface-variant flex flex-col items-center justify-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px] animate-spin">sync</span>
                <span>Scanning open dispatch pool...</span>
              </div>
            ) : availableJobs.length === 0 ? (
              <div className="py-16 text-center flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant">
                  <span className="material-symbols-outlined text-[24px]">verified</span>
                </div>
                <div className="flex flex-col gap-1 max-w-md">
                  <span className="font-headline-sm text-sm font-bold text-on-surface">
                    No Pending Jobs in {territoryCity}
                  </span>
                  <span className="text-xs text-on-surface-variant font-body-sm">
                    All client inspection bookings in your city have currently been accepted or fulfilled. New orders will appear here automatically.
                  </span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-space-md">
                {availableJobs.map((job) => (
                  <div
                    key={job.id}
                    className="p-space-md bg-surface-container-low/60 rounded-xl border border-outline-variant/40 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-space-md hover:border-primary/50 transition-all shadow-xs"
                  >
                    <div className="flex flex-col gap-1 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold text-primary">{job.orderNo}</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-label-mono-sm font-bold bg-amber-100 text-amber-900">
                          {job.tier}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          Fee: ₹{job.price.toLocaleString()}
                        </span>
                        <span className="text-[11px] text-on-surface-variant font-mono">Booked on {job.date}</span>
                      </div>

                      <span className="font-headline-sm text-lg font-bold text-on-surface">{job.vehicleName}</span>

                      <div className="flex items-center gap-1.5 text-xs text-on-surface-variant font-body-sm flex-wrap">
                        <span className="material-symbols-outlined text-primary text-[15px]">location_on</span>
                        <span className="font-medium text-on-surface">{job.locationPin || job.city}</span>
                      </div>

                      <div className="text-xs text-on-surface-variant font-mono">
                        Reg: <strong className="text-on-surface">{job.regNo}</strong> • Seller Phone: {job.sellerPhone}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 w-full lg:w-auto justify-end">
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                          job.locationPin || job.city
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-2 bg-surface-container text-on-surface border border-outline-variant/40 font-headline-sm text-xs font-bold rounded-lg hover:bg-surface-container-high transition-colors flex items-center gap-1.5 shadow-xs"
                        title="View Location on Google Maps"
                      >
                        <span className="material-symbols-outlined text-[16px]">map</span>
                        <span>Preview Map</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => handleClaimOrder(job.id)}
                        disabled={claimingId === job.id}
                        className="px-5 py-2.5 bg-primary text-on-primary font-headline-sm text-xs font-bold rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-2 shadow-md shadow-primary/25 disabled:opacity-50"
                      >
                        {claimingId === job.id ? (
                          <>
                            <span className="material-symbols-outlined text-[16px] animate-spin">sync</span>
                            <span>Claiming Job...</span>
                          </>
                        ) : (
                          <>
                            <span className="material-symbols-outlined text-[16px]">task_alt</span>
                            <span>Accept &amp; Claim Job</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ===================================================================== */}
        {/* TAB 2: MY ASSIGNED DISPATCHES */}
        {/* ===================================================================== */}
        {activeTab === 'assigned' && (
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 shadow-xl overflow-hidden p-space-lg flex flex-col gap-space-md">
            <div className="flex items-center justify-between border-b border-outline-variant/20 pb-3">
              <div className="flex flex-col">
                <h2 className="font-headline-sm text-base font-bold text-on-surface">
                  My Active Field Dispatches ({dispatches.length})
                </h2>
                <span className="font-body-sm text-xs text-on-surface-variant">
                  Inspections claimed by you or assigned by Operations.
                </span>
              </div>
              <span className="font-label-mono-sm text-xs text-emerald-700 font-bold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                Terminal Active
              </span>
            </div>

            {loading ? (
              <div className="py-12 text-center text-xs font-label-mono-sm text-on-surface-variant flex flex-col items-center justify-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px] animate-spin">sync</span>
                <span>Loading your active assignments...</span>
              </div>
            ) : dispatches.length === 0 ? (
              <div className="py-16 text-center flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant">
                  <span className="material-symbols-outlined text-[24px]">assignment_turned_in</span>
                </div>
                <div className="flex flex-col gap-1 max-w-md">
                  <span className="font-headline-sm text-sm font-bold text-on-surface">
                    No Active Dispatches Assigned
                  </span>
                  <span className="text-xs text-on-surface-variant font-body-sm">
                    Switch to the <strong>Available Jobs</strong> tab above to claim an open vehicle inspection in your city.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('available')}
                  className="px-4 py-2 bg-primary text-on-primary font-bold text-xs rounded-lg hover:bg-primary/90 transition-colors mt-2"
                >
                  View Open Job Pool ({availableJobs.length})
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-space-md">
                {dispatches.map((disp) => (
                  <div
                    key={disp.id}
                    className="p-space-md bg-surface-container-low/40 rounded-xl border border-outline-variant/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-space-sm hover:border-primary/40 transition-colors"
                  >
                    <Link
                      href={`/field-workspace?orderId=${disp.id}`}
                      className="flex flex-col gap-1 group flex-1"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-primary group-hover:underline">
                          {disp.orderNo}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-label-mono-sm font-bold ${
                            disp.status === 'COMPLETED'
                              ? 'bg-emerald-100 text-emerald-900'
                              : disp.status === 'IN_PROGRESS'
                              ? 'bg-blue-100 text-blue-900'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {disp.status}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-800 bg-emerald-100 border border-emerald-300 px-1.5 py-0.5 rounded">
                          <span className="material-symbols-outlined text-[12px]">check_circle</span>
                          <span>Assigned to You ({disp.city})</span>
                        </span>
                      </div>
                      <span className="font-headline-sm text-base font-bold text-on-surface group-hover:text-primary transition-colors flex items-center gap-2">
                        <span>{disp.vehicleName}</span>
                        <span className="material-symbols-outlined text-[16px] opacity-0 group-hover:opacity-100 transition-opacity">
                          arrow_forward
                        </span>
                      </span>
                      <span className="text-xs text-on-surface-variant font-mono">
                        {disp.regNo} • {disp.city} ({disp.locationPin})
                      </span>
                      <span className="text-xs text-on-surface-variant">Seller Contact: {disp.sellerPhone}</span>
                    </Link>

                    <div className="flex items-center gap-2 mt-2 sm:mt-0 flex-wrap">
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                          disp.locationPin || disp.city
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-2 bg-emerald-50 text-emerald-800 border border-emerald-300 font-headline-sm text-xs font-bold rounded-lg hover:bg-emerald-100 transition-colors flex items-center gap-1.5 shadow-xs"
                        title="Open Google Maps Turn-by-Turn Navigation"
                      >
                        <span className="material-symbols-outlined text-[16px] text-emerald-700">near_me</span>
                        <span>Navigate</span>
                      </a>
                      {disp.status === 'COMPLETED' && (
                        <Link
                          href={`/dossier?id=${disp.id}`}
                          className="px-3.5 py-2 bg-surface-container text-on-surface font-headline-sm text-xs font-bold rounded-lg hover:bg-surface-container-high transition-colors"
                        >
                          View Dossier
                        </Link>
                      )}
                      <Link
                        href={`/field-workspace?orderId=${disp.id}`}
                        className="px-4 py-2 bg-primary text-on-primary font-headline-sm text-xs font-bold rounded-lg hover:bg-primary-container hover:text-on-primary-container transition-colors flex items-center gap-1.5 shadow-sm"
                      >
                        <span className="material-symbols-outlined text-[16px]">edit_document</span>
                        <span>{disp.status === 'COMPLETED' ? 'Edit Audit Data' : 'Start Audit Checklist →'}</span>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
