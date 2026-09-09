'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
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
  const isInspector = user?.role === 'inspector';

  // Strict role guard: Buyers have no business on the inspector portal
  useEffect(() => {
    if (user && user.role === 'buyer') {
      router.replace('/dashboard');
    }
  }, [user, router]);

  const [dispatches, setDispatches] = useState<InspectorDispatch[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDispatches() {
      if (!user?.id) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        // Query server API (bypasses RLS blocks)
        const params = new URLSearchParams();
        if (user.id) params.set('inspectorId', user.id);
        if (user.inspectorId) params.set('techId', user.inspectorId);

        const res = await fetch(`/api/inspector/dispatches?${params.toString()}`);
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.dispatches)) {
            setDispatches(
              json.dispatches.map((item: any) => ({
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
            return;
          }
        }

        // Direct Supabase fallback
        const supabase = createClient();
        const { data, error } = await supabase
          .from('inspection_orders')
          .select('*')
          .or(`inspector_id.eq.${user.id},inspector_id.eq.${user.inspectorId || 'NONE'}`)
          .order('created_at', { ascending: false });

        if (!error && data) {
          setDispatches(
            data.map((item: any) => ({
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
        console.warn('Failed to load inspector dispatches:', err);
      } finally {
        setLoading(false);
      }
    }

    loadDispatches();
  }, [user]);

  if (user && user.role === 'buyer') {
    return (
      <div className="w-full min-h-[calc(100vh-5rem)] flex flex-col items-center justify-center p-6 text-center">
        <span className="material-symbols-outlined text-primary text-[48px] animate-spin mb-4">sync</span>
        <h2 className="text-xl font-bold text-on-surface">Redirecting to Your Buyer Dashboard...</h2>
        <p className="text-sm text-on-surface-variant mt-2">Inspector tools are reserved for certified diagnostic technicians.</p>
      </div>
    );
  }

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
                  Inspectors access 210-point field checklists, OBD scanners, and payout logs.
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
              {user?.city || 'Bengaluru'} Region • Certified Specialist Terminal
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={dispatches.length > 0 ? `/field-workspace?orderId=${dispatches[0].id}` : '/field-workspace'}
              className="px-space-lg py-3 bg-primary-container text-on-primary-container font-headline-sm font-bold text-sm rounded-lg hover:bg-primary transition-colors shadow-md shadow-primary/20 flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">speed</span>
              <span>Open Field Diagnostic Tool</span>
            </Link>
          </div>
        </div>

        {/* Dispatches List or Empty State */}
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 shadow-xl overflow-hidden p-space-lg flex flex-col gap-space-md">
          <div className="flex items-center justify-between border-b border-outline-variant/20 pb-3">
            <div className="flex flex-col">
              <h2 className="font-headline-sm text-base font-bold text-on-surface">
                Assigned Vehicle Dispatches ({dispatches.length})
              </h2>
              <span className="font-body-sm text-xs text-on-surface-variant">
                Real-time inspection assignments dispatched across your operational territory.
              </span>
            </div>
            <span className="font-label-mono-sm text-xs text-emerald-700 font-bold flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Dispatch Sync Active
            </span>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs font-label-mono-sm text-on-surface-variant flex flex-col items-center justify-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px] animate-spin">sync</span>
              <span>Loading active field assignments...</span>
            </div>
          ) : dispatches.length === 0 ? (
            <div className="py-16 text-center flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant">
                <span className="material-symbols-outlined text-[24px]">assignment_turned_in</span>
              </div>
              <div className="flex flex-col gap-1 max-w-md">
                <span className="font-headline-sm text-sm font-bold text-on-surface">
                  No Assigned Dispatches
                </span>
                <span className="text-xs text-on-surface-variant font-body-sm">
                  You currently have no active vehicle appointments. When clients book in your city, our automated dispatch engine routes assignments directly to your Tech queue.
                </span>
              </div>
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
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {disp.status}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-800 bg-emerald-100 border border-emerald-300 px-1.5 py-0.5 rounded">
                        <span className="material-symbols-outlined text-[12px]">near_me</span>
                        <span>Auto-Dispatched ({disp.city})</span>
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
                      href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(disp.locationPin || disp.city)}`}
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

      </div>
    </div>
  );
}
