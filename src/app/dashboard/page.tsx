'use client';

import Link from 'next/link';
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { createClient } from '@/lib/supabase/client';

interface UserInspection {
  id: string;
  orderNo: string;
  vehicleName: string;
  regNo: string;
  city: string;
  locationPin: string;
  inspectorName?: string;
  inspectorCity?: string;
  status: string;
  tier: string;
  price: number;
  healthScore?: number;
  askingPrice?: string;
  fairPrice?: string;
  date: string;
  arrivedAt?: string | null;
  paymentStatus?: string | null;
  paymentMethod?: string | null;
}

function DashboardContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const isNewlyBooked = searchParams.get('booked') === 'true';

  const { user } = useAuth();
  const isBuyer = user?.role === 'buyer';

  // Strict role guard: Admins and Inspectors visiting client dashboard get redirected to their portals
  useEffect(() => {
    if (user) {
      if (user.role === 'admin') {
        router.replace('/admin');
      } else if (user.role === 'inspector') {
        router.replace('/inspector-portal');
      }
    }
  }, [user, router]);

  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [inspections, setInspections] = useState<UserInspection[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadClientOrders() {
      if (!user?.id) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from('inspection_orders')
          .select('*, report_dossiers(*)')
          .eq('client_id', user.id)
          .order('created_at', { ascending: false });

        if (!error && data) {
          // Resolve inspector names
          const inspectorIds = Array.from(new Set(data.map((o: any) => o.inspector_id).filter(Boolean)));
          const inspectorMap = new Map<string, { name: string; city: string }>();

          if (inspectorIds.length > 0) {
            const { data: profs } = await supabase
              .from('profiles')
              .select('id, name, city')
              .in('id', inspectorIds);

            if (profs) {
              profs.forEach((p: any) => inspectorMap.set(p.id, { name: p.name, city: p.city }));
            }
          }

          setInspections(
            data.map((item: any) => {
              const matchedInsp = item.inspector_id ? inspectorMap.get(item.inspector_id) : null;
              const rawDossier = item.report_dossiers;
              const dossier = Array.isArray(rawDossier) ? rawDossier[0] : rawDossier;
              const meta = dossier?.obd_fault_logs?.service_meta || {};

              return {
                id: item.id,
                orderNo: item.order_no,
                vehicleName: item.vehicle_name,
                regNo: item.reg_no,
                city: item.city,
                locationPin: item.location_pin,
                inspectorName: matchedInsp?.name || (item.inspector_id ? 'Assigned Field Specialist' : undefined),
                inspectorCity: matchedInsp?.city || item.city,
                status: item.status,
                tier: item.tier,
                price: item.price,
                healthScore: item.health_score,
                askingPrice: item.asking_price,
                fairPrice: item.fair_price,
                date: new Date(item.created_at).toLocaleDateString(),
                arrivedAt: meta.arrived_at || null,
                paymentStatus: meta.payment_status || null,
                paymentMethod: meta.payment_method || null,
              };
            })
          );
        }
      } catch (err) {
        console.warn('Failed to load orders', err);
      } finally {
        setLoading(false);
      }
    }

    loadClientOrders();
  }, [user]);

  const filteredInspections = inspections.filter((item) => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'completed') return item.status === 'COMPLETED';
    if (activeFilter === 'active') return item.status === 'BOOKED' || item.status === 'IN_PROGRESS';
    return true;
  });

  // Prevent flashing client portal if user is admin or inspector
  if (user && (user.role === 'admin' || user.role === 'inspector')) {
    return (
      <div className="w-full min-h-screen bg-surface flex items-center justify-center">
        <div className="p-space-xl bg-surface-container-lowest rounded-2xl border border-outline-variant/30 flex flex-col items-center gap-3 shadow-md">
          <span className="material-symbols-outlined text-primary text-[32px] animate-spin">sync</span>
          <span className="font-label-mono-sm text-xs text-on-surface-variant font-bold">
            Redirecting to {user.role === 'admin' ? 'Operations Command Center' : 'Inspector Terminal'}...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-surface py-space-xl px-gutter-desktop">
      <div className="max-w-7xl mx-auto flex flex-col gap-space-lg">
        
        {/* Booking Confirmation Alert */}
        {isNewlyBooked && (
          <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-space-md flex items-center justify-between gap-space-md shadow-xs">
            <div className="flex items-center gap-space-sm">
              <span className="material-symbols-outlined text-emerald-700 text-[28px]">task_alt</span>
              <div className="flex flex-col">
                <strong className="font-headline-sm text-sm text-emerald-950 font-bold">
                  Inspection Successfully Booked!
                </strong>
                <span className="font-body-sm text-xs text-emerald-800">
                  Your order is queued and automatically dispatched to a certified field specialist in your vehicle&apos;s city.
                </span>
              </div>
            </div>
            <span className="px-2.5 py-1 bg-emerald-100 text-emerald-900 rounded-lg text-xs font-label-mono-sm font-bold border border-emerald-300">
              DISPATCH ASSIGNED
            </span>
          </div>
        )}

        {/* Unauthenticated Alert */}
        {!user && (
          <div className="bg-amber-50 border border-amber-300 rounded-xl p-space-md flex flex-col md:flex-row items-start md:items-center justify-between gap-space-md">
            <div className="flex items-center gap-space-sm">
              <span className="material-symbols-outlined text-amber-800 text-[28px]">account_circle</span>
              <div className="flex flex-col">
                <strong className="font-headline-sm text-sm text-amber-950 font-bold">
                  Sign in to view your requested inspections &amp; download forensic dossiers.
                </strong>
                <span className="font-body-sm text-xs text-amber-800">
                  Clients get unedited 210-point audit reports, micrometer paint charts, and OBD logs.
                </span>
              </div>
            </div>
            <Link
              href="/login"
              className="px-space-md py-2 bg-amber-800 text-white font-label-mono-sm text-xs font-bold rounded-lg hover:bg-amber-900 transition-colors whitespace-nowrap shadow-xs"
            >
              Sign In as Client
            </Link>
          </div>
        )}

        {/* Top Header Card */}
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-space-lg shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-space-md">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="font-label-mono-sm text-xs font-bold text-primary uppercase tracking-widest">
                CLIENT PORTAL
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            </div>
            <h1 className="font-headline-lg text-2xl md:text-3xl font-bold text-on-surface">
              My Vehicle Inspections
            </h1>
            <span className="font-body-sm text-xs text-on-surface-variant">
              Live updates, unedited micrometer readings, OBD diagnostics, and complete forensic dossiers.
            </span>
          </div>

          <Link
            href="/book"
            className="px-space-lg py-3 bg-primary text-on-primary font-headline-sm font-bold text-sm rounded-lg hover:bg-primary-container hover:text-on-primary-container transition-colors shadow-md shadow-primary/20 flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">add_circle</span>
            <span>Book New Inspection</span>
          </Link>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 bg-surface-container-low p-1.5 rounded-xl border border-outline-variant/30 font-label-mono-sm text-xs w-fit">
          <button
            onClick={() => setActiveFilter('all')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
              activeFilter === 'all'
                ? 'bg-primary-container text-on-primary-container'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            All Bookings ({inspections.length})
          </button>
          <button
            onClick={() => setActiveFilter('active')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
              activeFilter === 'active'
                ? 'bg-primary-container text-on-primary-container'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Active
          </button>
          <button
            onClick={() => setActiveFilter('completed')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
              activeFilter === 'completed'
                ? 'bg-primary-container text-on-primary-container'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Completed
          </button>
        </div>

        {/* List of Inspections or Empty State */}
        {loading ? (
          <div className="py-16 text-center text-xs font-label-mono-sm text-on-surface-variant flex flex-col items-center justify-center gap-2">
            <span className="material-symbols-outlined text-primary text-[24px] animate-spin">sync</span>
            <span>Loading your vehicle inspections...</span>
          </div>
        ) : filteredInspections.length === 0 ? (
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 shadow-xl p-space-2xl flex flex-col items-center justify-center text-center gap-4">
            <div className="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant">
              <span className="material-symbols-outlined text-[32px]">directions_car</span>
            </div>
            <div className="flex flex-col gap-1 max-w-md">
              <h2 className="font-headline-md text-xl font-bold text-on-surface">No Vehicle Inspections Yet</h2>
              <p className="font-body-sm text-xs text-on-surface-variant">
                You haven&apos;t booked an inspection yet. Order our forensic 210-point mechanical and frame audit before purchasing any pre-owned car.
              </p>
            </div>
            <Link
              href="/book"
              className="px-6 py-2.5 bg-primary text-on-primary font-headline-sm font-bold text-xs rounded-lg hover:bg-primary-container hover:text-on-primary-container transition-colors shadow-sm"
            >
              Book Your First Inspection →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-space-md">
            {filteredInspections.map((item) => (
              <div
                key={item.id}
                className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 shadow-xl p-space-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-space-md"
              >
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-primary">{item.orderNo}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-label-mono-sm font-bold bg-surface-container text-on-surface-variant border border-outline-variant/30">
                      {item.status}
                    </span>
                    {item.arrivedAt && item.status !== 'COMPLETED' && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-label-mono-sm font-bold bg-blue-100 text-blue-900 border border-blue-300 flex items-center gap-1">
                        <span className="material-symbols-outlined text-[12px] text-blue-700">location_on</span>
                        <span>Tech On-Site</span>
                      </span>
                    )}
                    {item.paymentStatus === 'PAID' ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-label-mono-sm font-bold bg-emerald-100 text-emerald-900 border border-emerald-300 flex items-center gap-1">
                        <span className="material-symbols-outlined text-[12px] text-emerald-700">check_circle</span>
                        <span>Paid ({item.paymentMethod === 'CASH' ? 'Cash' : 'Online'})</span>
                      </span>
                    ) : item.status === 'COMPLETED' ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-label-mono-sm font-bold bg-amber-100 text-amber-900 border border-amber-300">
                        Payment Pending
                      </span>
                    ) : null}
                    <span className="text-xs text-on-surface-variant">{item.date}</span>
                  </div>
                  <h3 className="font-headline-md text-lg font-bold text-on-surface">{item.vehicleName}</h3>
                  <span className="font-mono text-xs text-on-surface-variant">
                    {item.regNo} • {item.city} ({item.locationPin})
                  </span>

                  {item.inspectorName ? (
                    <div className="flex items-center gap-1.5 text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-md w-fit mt-1">
                      <span className="material-symbols-outlined text-[15px] text-emerald-700">engineering</span>
                      <span>Assigned Specialist: <strong>{item.inspectorName}</strong> ({item.inspectorCity} Local Hub)</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-xs text-amber-900 bg-amber-50 border border-amber-200 px-2 py-1 rounded-md w-fit mt-1">
                      <span className="material-symbols-outlined text-[15px] text-amber-700">schedule</span>
                      <span>Matching certified technician in {item.city}...</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex flex-col text-right">
                    <span className="font-label-mono-sm text-[10px] text-on-surface-variant uppercase">Audit Tier</span>
                    <span className="font-headline-sm text-sm font-bold text-on-surface">
                      {item.tier} (₹{item.price})
                    </span>
                  </div>
                  <Link
                    href={`/dossier?id=${item.id}`}
                    className="px-4 py-2 bg-primary-container text-on-primary-container font-headline-sm text-xs font-bold rounded-lg hover:bg-primary transition-colors shadow-xs flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      {item.status === 'COMPLETED' ? 'verified' : 'timeline'}
                    </span>
                    <span>{item.status === 'COMPLETED' ? 'View Dossier' : 'Track Booking'}</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full min-h-screen flex items-center justify-center font-label-mono-sm text-xs">
          Loading buyer dashboard...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
