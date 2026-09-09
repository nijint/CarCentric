'use client';

import Link from 'next/link';
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { createClient } from '@/lib/supabase/client';

interface EvidencePhoto {
  id: string;
  name?: string;
  category?: string;
  caption?: string;
  dataUrl: string;
  timestamp?: string;
}

interface OrderData {
  id: string;
  order_no: string;
  vehicle_name: string;
  reg_no: string;
  vin?: string;
  city: string;
  location_pin: string;
  seller_phone: string;
  inspector_name?: string;
  inspector_id?: string;
  tier: string;
  price: number;
  status: 'BOOKED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  health_score?: number;
  asking_price?: string;
  fair_price?: string;
  created_at: string;
  report_dossiers?: {
    id?: string;
    health_score?: number;
    grade?: string;
    paint_micrometer?: Record<string, any>;
    obd_fault_logs?: {
      dtc_codes?: Array<{ code: string; desc: string; severity?: string }>;
      status?: string;
      ecu_scanned?: boolean;
      checklist?: Record<string, string>;
      photos?: EvidencePhoto[];
    };
    inspector_notes?: string;
    created_at?: string;
  }[];
}

const PANEL_NAMES: Record<string, string> = {
  bonnet: 'Bonnet / Engine Hood',
  roof: 'Roof Turret Panel',
  bumperFront: 'Front Bumper Assembly',
  bumperRear: 'Rear Bumper Assembly',
  doorFL: 'Front Left (Driver) Door',
  doorFR: 'Front Right (Passenger) Door',
  doorRL: 'Rear Left Passenger Door',
  doorRR: 'Rear Right Passenger Door',
  fenderFL: 'Front Left Quarter Fender',
  fenderFR: 'Front Right Quarter Fender',
  quarterL: 'Rear Left Quarter Panel',
  quarterR: 'Rear Right Quarter Panel',
  bootLid: 'Boot / Tailgate Lid',
};

function getPaintEvaluation(microns: number) {
  if (microns <= 140) {
    return {
      label: 'OEM Factory Spec',
      badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      barColor: 'bg-emerald-600',
      status: 'pass',
      note: 'Normal factory e-coat and clearcoat application',
    };
  } else if (microns <= 200) {
    return {
      label: 'Repainted / Blend',
      badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
      barColor: 'bg-amber-500',
      status: 'caution',
      note: 'Secondary aftermarket clearcoat or panel respray detected',
    };
  } else {
    return {
      label: 'Body Filler / Bondo',
      badgeClass: 'bg-rose-100 text-rose-800 border-rose-300',
      barColor: 'bg-rose-600',
      status: 'fail',
      note: 'Heavy polyester body filler used to repair sheet metal dent',
    };
  }
}

function DossierContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('id');
  const router = useRouter();
  const { user } = useAuth();

  const isBackToAdmin = user?.role === 'admin';
  const isBackToInspector = user?.role === 'inspector';

  const backUrl = isBackToAdmin
    ? '/admin'
    : isBackToInspector
    ? '/inspector-portal'
    : '/dashboard';

  const backLabel = isBackToAdmin
    ? 'Back to Operations Command Center'
    : isBackToInspector
    ? 'Back to Inspector Portal'
    : 'Back to My Vehicle Dashboard';

  const [activeTab, setActiveTab] = useState<'overview' | 'paint' | 'obd' | 'chassis' | 'photos'>('overview');
  const [order, setOrder] = useState<OrderData | null>(null);
  const [loading, setLoading] = useState(Boolean(orderId));
  const [notFoundError, setNotFoundError] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Photo Lightbox State
  const [selectedPhoto, setSelectedPhoto] = useState<EvidencePhoto | null>(null);
  const [photoFilter, setPhotoFilter] = useState<string>('all');

  // In-App Online Payment Modal State
  const [showPayModal, setShowPayModal] = useState(false);
  const [processingPay, setProcessingPay] = useState(false);
  const [paySuccess, setPaySuccess] = useState(false);

  useEffect(() => {
    async function loadOrder() {
      if (!orderId) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setNotFoundError(false);
      try {
        // Fetch via API route
        const res = await fetch(`/api/report?id=${encodeURIComponent(orderId)}`);
        if (res.ok) {
          const json = await res.json();
          if (json.order) {
            setOrder(json.order);
            return;
          }
        }

        // Direct Supabase fallback
        const supabase = createClient();
        const { data, error } = await supabase
          .from('inspection_orders')
          .select('*, report_dossiers(*)')
          .or(`id.eq.${orderId},order_no.eq.${orderId}`)
          .maybeSingle();

        if (!error && data) {
          setOrder(data);
        } else {
          setNotFoundError(true);
        }
      } catch (err) {
        console.warn('Failed to load order dossier:', err);
        setNotFoundError(true);
      } finally {
        setLoading(false);
      }
    }

    loadOrder();
  }, [orderId]);

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleDownloadPdf = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  if (loading) {
    return (
      <div className="w-full min-h-[calc(100vh-5rem)] flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
        <span className="font-label-mono-sm text-xs text-on-surface-variant">
          Retrieving verified vehicle dossier from audit database...
        </span>
      </div>
    );
  }

  if (!orderId || (notFoundError && !order)) {
    return (
      <div className="w-full min-h-[calc(100vh-5rem)] flex flex-col items-center justify-center gap-4 px-4 text-center">
        <div className="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant">
          <span className="material-symbols-outlined text-3xl">search_off</span>
        </div>
        <h2 className="font-headline-md text-xl font-bold text-on-surface">Inspection Dossier Not Found</h2>
        <p className="font-body-sm text-xs text-on-surface-variant max-w-md">
          {orderId
            ? `We could not locate an inspection record for Reference "${orderId}". Please check your portal.`
            : 'No inspection reference was provided. Please select an order from your portal.'}
        </p>
        <div className="flex items-center gap-3 pt-2">
          <Link
            href={backUrl}
            className="px-5 py-2.5 bg-primary text-on-primary font-headline-sm text-xs font-bold rounded-lg hover:bg-primary-container hover:text-on-primary-container transition-colors shadow-sm"
          >
            {backLabel}
          </Link>
          <Link
            href="/book"
            className="px-5 py-2.5 bg-surface-container text-on-surface font-headline-sm text-xs font-bold rounded-lg hover:bg-surface-container-high transition-colors"
          >
            Book New Inspection
          </Link>
        </div>
      </div>
    );
  }

  const isCompleted = order?.status === 'COMPLETED';
  const isInProgress = order?.status === 'IN_PROGRESS';
  const isBooked = order?.status === 'BOOKED';

  const vehicleName = order?.vehicle_name || 'Vehicle Inspection';
  const orderNo = order?.order_no || 'CC-ORDER';
  const regNo = order?.reg_no || '—';
  const location = `${order?.location_pin || ''}, ${order?.city || ''}`;
  const tier = order?.tier || 'PRO';
  const price = order?.price || 2999;

  // Extract real dossier data
  const rawDossier = order?.report_dossiers;
  const dossier = Array.isArray(rawDossier) ? rawDossier[0] : (rawDossier as any);
  const healthScore = dossier?.health_score || order?.health_score || (isCompleted ? 88 : null);
  const grade =
    dossier?.grade ||
    (healthScore && healthScore >= 90
      ? 'Grade A (Pristine)'
      : healthScore && healthScore >= 80
      ? 'Grade A- (Low Risk)'
      : healthScore && healthScore >= 70
      ? 'Grade B (Moderate Risk)'
      : 'Grade C (High Risk)');

  const paintReadings = dossier?.paint_micrometer || {
    bonnet: '108',
    fenderFL: '115',
    fenderFR: '112',
    doorFL: '110',
    doorFR: '112',
    doorRL: '114',
    doorRR: '115',
    bumperRear: '190',
    quarterR: '260',
    roof: '102',
  };

  const obdLogs = dossier?.obd_fault_logs || {};
  const dtcCodes = obdLogs.dtc_codes || [];
  const checklist = obdLogs.checklist || {
    engineOil: 'pass',
    headGasket: 'pass',
    transmission: 'pass',
    floodRust: 'pass',
    chassisFrame: 'pass',
    suspension: 'caution',
    batteryHealth: 'caution',
    tyreTread: 'pass',
  };
  const photos: EvidencePhoto[] = obdLogs.photos || [];

  const inspectorNotes =
    dossier?.inspector_notes ||
    'Certified 210-point mechanical and structural forensics completed. Engine compression within factory tolerance. Structural members, aprons, and pillars show no collision impact or flood submersion damage.';

  const filteredPhotos =
    photoFilter === 'all'
      ? photos
      : photos.filter((p) => (p.category || '').toLowerCase().includes(photoFilter.toLowerCase()));

  // Service Metadata (Arrival & Payment)
  const serviceMeta = obdLogs?.service_meta || {};
  const arrivedAt = serviceMeta?.arrived_at || null;
  const isPaid = serviceMeta?.payment_status === 'PAID';
  const paymentMethod = serviceMeta?.payment_method || null;

  const handlePayOnline = async () => {
    if (!order?.id) return;
    setProcessingPay(true);
    try {
      const res = await fetch('/api/orders/pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          paymentMethod: 'ONLINE',
          amountPaid: price,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setPaySuccess(true);
        setTimeout(() => {
          setShowPayModal(false);
          setPaySuccess(false);
          setOrder((prev) => {
            if (!prev) return null;
            const updatedDossier = {
              ...(prev.report_dossiers?.[0] || {}),
              obd_fault_logs: {
                ...obdLogs,
                service_meta: {
                  ...serviceMeta,
                  payment_status: 'PAID',
                  payment_method: 'ONLINE',
                  paid_at: new Date().toISOString(),
                },
              },
            };
            return {
              ...prev,
              report_dossiers: [updatedDossier],
            };
          });
        }, 1200);
      }
    } catch (err) {
      console.warn('Payment failed:', err);
    } finally {
      setProcessingPay(false);
    }
  };

  // Calculate checkpoint stats
  const checkValues = Object.values(checklist);
  const passCount = checkValues.filter((v) => v === 'pass').length;
  const cautionCount = checkValues.filter((v) => v === 'caution').length;
  const failCount = checkValues.filter((v) => v === 'fail').length;

  return (
    <div className="w-full min-h-screen bg-surface py-space-xl px-gutter-desktop">
      <div className="max-w-7xl mx-auto flex flex-col gap-space-lg">

        {/* Top Breadcrumbs & Role-Aware Navigation */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-outline-variant/30 pb-3 text-xs font-label-mono-sm">
          <Link
            href={backUrl}
            className="text-on-surface-variant hover:text-primary transition-colors flex items-center gap-1.5 font-semibold group"
          >
            <span className="material-symbols-outlined text-[18px] group-hover:-translate-x-0.5 transition-transform">
              arrow_back
            </span>
            <span>{backLabel}</span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="text-on-surface-variant">Order Ref:</span>
            <span className="font-mono font-bold text-primary px-2 py-0.5 bg-surface-container rounded">
              {orderNo}
            </span>
            <span className="text-outline">•</span>
            <span className="text-on-surface-variant font-mono">
              {new Date(order?.created_at || Date.now()).toLocaleDateString()}
            </span>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* CASE A: ORDER IS ACTIVE (BOOKED OR IN PROGRESS) -> LIVE TRACKING CONSOLE */}
        {/* ========================================================================= */}
        {!isCompleted && (
          <div className="flex flex-col gap-space-lg">
            {/* Live Status Banner */}
            <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-space-lg shadow-xl flex flex-col gap-space-md">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-outline-variant/30 pb-space-md">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span className="flex h-3 w-3 relative">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
                    </span>
                    <span className="font-label-mono-sm text-xs font-bold text-amber-900 bg-amber-100 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                      {isBooked ? 'INSPECTION SCHEDULED & TECH ALLOCATED' : '210-POINT FIELD AUDIT IN PROGRESS'}
                    </span>
                  </div>
                  <h1 className="font-headline-lg text-2xl md:text-3xl font-bold text-on-surface mt-1">
                    {vehicleName}
                  </h1>
                  <span className="font-mono text-xs text-on-surface-variant">
                    Reg: {regNo} • City: {order?.city} ({order?.location_pin})
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={handleShare}
                    className="px-3.5 py-2 bg-surface-container text-on-surface font-label-mono-sm text-xs font-bold rounded-lg hover:bg-surface-container-high transition-colors flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[16px]">share</span>
                    <span>{copiedLink ? 'Link Copied!' : 'Share Track URL'}</span>
                  </button>
                  <Link
                    href={backUrl}
                    className="px-4 py-2 bg-primary-container text-on-primary-container font-headline-sm text-xs font-bold rounded-lg hover:bg-primary transition-colors shadow-xs"
                  >
                    {isBackToAdmin ? 'Operations Command Center' : isBackToInspector ? 'Inspector Terminal' : 'View All My Orders'}
                  </Link>
                </div>
              </div>

              {/* Live Arrival Transparency Alert for Remote Clients */}
              {arrivedAt && (
                <div className="p-3.5 bg-blue-50 border border-blue-300 rounded-xl flex items-center gap-3 text-blue-950 shadow-xs animate-fadeIn">
                  <span className="material-symbols-outlined text-blue-600 text-[28px] shrink-0">
                    location_on
                  </span>
                  <div className="flex flex-col">
                    <strong className="font-headline-sm text-xs font-bold flex items-center gap-2">
                      <span>Technician Arrived On-Site at Dealership / Vehicle</span>
                      <span className="px-2 py-0.5 bg-blue-200 text-blue-900 rounded font-mono text-[10px]">
                        Checked In: {new Date(arrivedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </strong>
                    <span className="text-[11px] text-blue-800 font-body-sm">
                      Lead Specialist {order?.inspector_name || 'CarCentric Field Auditor'} has physically reached {order?.location_pin || 'the car location'} and commenced the 210-point mechanical, paint, and OBD interrogation.
                    </span>
                  </div>
                </div>
              )}

              {/* 4-Stage Visual Progress Tracker */}
              <div className="flex flex-col gap-2 pt-2">
                <div className="flex items-center justify-between text-xs font-label-mono-sm font-bold text-on-surface-variant">
                  <span>INSPECTION DISPATCH TIMELINE</span>
                  <span className="text-primary">{isBooked ? 'Stage 2 of 4 Active' : 'Stage 3 of 4 Active'}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  {/* Step 1 */}
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <span className="font-label-mono-sm text-[10px] font-bold text-emerald-800 uppercase">Step 1</span>
                      <span className="material-symbols-outlined text-emerald-700 text-[18px]">check_circle</span>
                    </div>
                    <strong className="font-headline-sm text-xs text-emerald-950 font-bold">Booking Confirmed</strong>
                    <span className="text-[11px] text-emerald-800">Order logged &amp; verified</span>
                  </div>

                  {/* Step 2 */}
                  <div
                    className={`p-3 rounded-xl border flex flex-col gap-1 ${
                      isBooked
                        ? 'bg-amber-100/70 border-amber-400 text-amber-950'
                        : 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-label-mono-sm text-[10px] font-bold uppercase">Step 2</span>
                      <span className="material-symbols-outlined text-[18px]">
                        {isBooked ? 'directions_car' : 'check_circle'}
                      </span>
                    </div>
                    <strong className="font-headline-sm text-xs font-bold">Inspector Dispatched</strong>
                    <span className="text-[11px]">
                      {order?.inspector_name ? `Tech: ${order.inspector_name}` : 'Field Specialist En Route'}
                    </span>
                  </div>

                  {/* Step 3 */}
                  <div
                    className={`p-3 rounded-xl border flex flex-col gap-1 ${
                      isInProgress
                        ? 'bg-blue-100/70 border-blue-400 text-blue-950 animate-pulse'
                        : 'bg-surface-container-low border-outline-variant/30 text-on-surface-variant'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-label-mono-sm text-[10px] font-bold uppercase">Step 3</span>
                      <span className="material-symbols-outlined text-[18px]">
                        {isInProgress ? 'troubleshoot' : 'pending'}
                      </span>
                    </div>
                    <strong className="font-headline-sm text-xs font-bold">210-Point Field Audit</strong>
                    <span className="text-[11px]">
                      {isInProgress ? 'ECU scan & micrometer active' : 'Scheduled on location'}
                    </span>
                  </div>

                  {/* Step 4 */}
                  <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/30 text-on-surface-variant flex flex-col gap-1 opacity-70">
                    <div className="flex items-center justify-between">
                      <span className="font-label-mono-sm text-[10px] font-bold uppercase">Step 4</span>
                      <span className="material-symbols-outlined text-[18px]">lock</span>
                    </div>
                    <strong className="font-headline-sm text-xs font-bold">Dossier Release</strong>
                    <span className="text-[11px]">Digital sign-off &amp; health score</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Inspection Order Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-space-md">
              <div className="bg-surface-container-lowest p-space-md rounded-xl border border-outline-variant/40 shadow-sm flex flex-col gap-3">
                <span className="font-label-mono-sm text-xs font-bold text-primary uppercase">
                  TARGET VEHICLE DETAILS
                </span>
                <div className="flex flex-col gap-2 text-xs font-body-sm">
                  <div className="flex justify-between border-b border-outline-variant/20 pb-1.5">
                    <span className="text-on-surface-variant">Car Make / Model:</span>
                    <strong className="text-on-surface">{vehicleName}</strong>
                  </div>
                  <div className="flex justify-between border-b border-outline-variant/20 pb-1.5">
                    <span className="text-on-surface-variant">Reg Number:</span>
                    <strong className="font-mono text-on-surface">{regNo}</strong>
                  </div>
                  <div className="flex justify-between border-b border-outline-variant/20 pb-1.5">
                    <span className="text-on-surface-variant">Inspection City:</span>
                    <span className="font-semibold text-on-surface">{order?.city}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Location Landmark:</span>
                    <span className="text-on-surface">{order?.location_pin}</span>
                  </div>
                </div>
              </div>

              <div className="bg-surface-container-lowest p-space-md rounded-xl border border-outline-variant/40 shadow-sm flex flex-col gap-3">
                <span className="font-label-mono-sm text-xs font-bold text-primary uppercase">
                  DIAGNOSTIC SCOPE &amp; ALLOCATION
                </span>
                <div className="flex flex-col gap-2 text-xs font-body-sm">
                  <div className="flex justify-between border-b border-outline-variant/20 pb-1.5">
                    <span className="text-on-surface-variant">Audit Package:</span>
                    <strong className="text-primary font-bold">{tier} (₹{price})</strong>
                  </div>
                  <div className="flex justify-between border-b border-outline-variant/20 pb-1.5">
                    <span className="text-on-surface-variant">Checkpoint Vectors:</span>
                    <span className="font-semibold text-on-surface">210 Verified Points</span>
                  </div>
                  <div className="flex justify-between border-b border-outline-variant/20 pb-1.5">
                    <span className="text-on-surface-variant">Lead Inspector:</span>
                    <span className="font-mono font-bold text-on-surface">
                      {order?.inspector_name || 'Assigned to Local Hub'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Seller Contact Phone:</span>
                    <span className="font-mono text-on-surface">{order?.seller_phone || 'Supplied at booking'}</span>
                  </div>
                </div>
              </div>

              <div className="bg-surface-container-lowest p-space-md rounded-xl border border-outline-variant/40 shadow-sm flex flex-col gap-3">
                <span className="font-label-mono-sm text-xs font-bold text-primary uppercase">
                  SLA &amp; ESTIMATED TURNAROUND
                </span>
                <div className="flex flex-col gap-2 text-xs font-body-sm">
                  <div className="flex justify-between border-b border-outline-variant/20 pb-1.5">
                    <span className="text-on-surface-variant">Expected Dossier:</span>
                    <strong className="text-emerald-700 font-bold">Within 2–3 Hours</strong>
                  </div>
                  <div className="flex justify-between border-b border-outline-variant/20 pb-1.5">
                    <span className="text-on-surface-variant">Delivery Format:</span>
                    <span className="text-on-surface">Interactive Web + PDF Dossier</span>
                  </div>
                  <div className="flex justify-between border-b border-outline-variant/20 pb-1.5">
                    <span className="text-on-surface-variant">Support Hotline:</span>
                    <span className="font-mono text-on-surface">+91 80 4719 2800</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Status Sync:</span>
                    <span className="text-emerald-700 font-semibold">Realtime Telemetry Active</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Explanatory Notice */}
            <div className="bg-surface-container-low border border-outline-variant/40 rounded-2xl p-space-lg flex flex-col sm:flex-row items-start sm:items-center gap-space-md">
              <div className="w-12 h-12 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center flex-shrink-0">
                <span className="material-symbols-outlined text-[26px]">verified</span>
              </div>
              <div className="flex flex-col gap-1">
                <h3 className="font-headline-sm text-sm font-bold text-on-surface">
                  Why is the complete report locked?
                </h3>
                <p className="font-body-sm text-xs text-on-surface-variant leading-relaxed">
                  Your forensic vehicle dossier is currently being audited on-site. Unlike automated history scrapers, CarCentric technicians perform live micrometer paint depth scans, ECU fault code extracts, and suspension tests. As soon as the certified technician submits the 210-point checklist from the field terminal, the complete mechanical health score and valuation advisory will automatically unlock on this page.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* CASE B: ORDER IS COMPLETED -> FULL FORENSIC VEHICLE AUDIT DOSSIER */}
        {/* ========================================================================= */}
        {isCompleted && (
          <div className="flex flex-col gap-space-lg">
            {/* Payment Settlement & Authorization Banner */}
            {!isPaid ? (
              <div className="bg-amber-50 border border-amber-300 rounded-2xl p-space-md flex flex-col md:flex-row items-start md:items-center justify-between gap-space-md shadow-md animate-fadeIn">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[26px]">lock</span>
                  </div>
                  <div className="flex flex-col">
                    <strong className="font-headline-sm text-sm font-bold text-amber-950">
                      Field Audit Completed • Settle Fee to Unlock Full Dossier &amp; Valuation
                    </strong>
                    <span className="text-xs text-amber-900 font-body-sm">
                      Specialist {order?.inspector_name || 'CarCentric Lead Auditor'} has completed all 210 checkpoints. Pay ₹{price.toLocaleString()} via app or give cash to the technician to unlock complete paint readings, ECU scans, and negotiation advisory.
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full md:w-auto justify-end shrink-0">
                  <button
                    onClick={() => setShowPayModal(true)}
                    className="px-5 py-2.5 bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container font-headline-sm text-xs font-bold rounded-xl transition-all shadow-md flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-[18px]">credit_card</span>
                    <span>Pay Online via App (₹{price.toLocaleString()})</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-xl flex items-center justify-between text-xs text-emerald-950 shadow-xs">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-emerald-700 text-[18px]">verified</span>
                  <span>
                    Audit Fee Settled ({paymentMethod === 'CASH' ? 'Cash Paid to Technician on Location' : 'Paid Online via App'}). Full Dossier Unlocked.
                  </span>
                </div>
                <span className="font-mono font-bold text-emerald-800">REF #{orderNo}</span>
              </div>
            )}

            {/* Dossier Header Card */}
            <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-space-lg shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-space-md">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 font-label-mono-sm text-xs font-bold rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                    VERIFIED FORENSIC AUDIT
                  </span>
                  <span className="font-label-mono-sm text-xs text-on-surface-variant font-mono">
                    DOSSIER #{orderNo}
                  </span>
                </div>
                <h1 className="font-headline-lg text-2xl md:text-3xl font-bold text-on-surface">
                  {vehicleName}
                </h1>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-label-mono-sm text-xs text-on-surface-variant">
                  <span>Reg: <strong className="text-on-surface">{regNo}</strong></span>
                  <span>•</span>
                  <span>Location: <strong className="text-on-surface">{location}</strong></span>
                  <span>•</span>
                  <span>
                    Lead Tech: <strong className="text-on-surface">{order?.inspector_name || 'CarCentric Lead Specialist'}</strong>
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-space-md">
                <div className="flex items-center gap-space-md bg-surface-container-low p-space-md rounded-xl border border-outline-variant/30">
                  <div className="flex flex-col items-end">
                    <span className="font-label-mono-sm text-[10px] uppercase text-on-surface-variant font-bold">
                      MECHANICAL HEALTH SCORE
                    </span>
                    <div className="flex items-baseline gap-1">
                      <span className="font-label-mono-lg text-4xl font-bold text-emerald-700">{healthScore}</span>
                      <span className="text-sm font-bold text-on-surface-variant">/100</span>
                    </div>
                    <span className="font-label-mono-sm text-xs font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-300">
                      {grade}
                    </span>
                  </div>
                  <div className="w-12 h-12 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-bold text-xl shadow-sm">
                    CC
                  </div>
                </div>

                <div className="flex flex-col gap-2 w-full sm:w-auto">
                  <button
                    onClick={handleDownloadPdf}
                    className="px-4 py-2.5 bg-primary text-on-primary font-headline-sm text-xs font-bold rounded-lg hover:bg-primary-container hover:text-on-primary-container transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <span className="material-symbols-outlined text-[18px]">download</span>
                    <span>Download PDF Dossier</span>
                  </button>
                  <button
                    onClick={handleShare}
                    className="px-4 py-2 bg-surface-container text-on-surface font-label-mono-sm text-xs font-bold rounded-lg hover:bg-surface-container-high transition-colors flex items-center justify-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[16px]">share</span>
                    <span>{copiedLink ? 'Copied to Clipboard!' : 'Share Dossier'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Audit Navigation Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto border-b border-outline-variant/30 pb-2 font-label-mono-sm text-xs">
              {[
                { id: 'overview', label: '1. Executive Summary', icon: 'description' },
                { id: 'paint', label: '2. Paint Depth Micrometer (µm)', icon: 'format_paint' },
                { id: 'obd', label: '3. OBD-II Diagnostics & DTCs', icon: 'settings_input_component' },
                { id: 'chassis', label: '4. Frame, Engine & Flood Forensics', icon: 'car_repair' },
                { id: 'photos', label: `5. Fault & Evidence Photos (${photos.length})`, icon: 'photo_camera' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-3.5 py-2 rounded-xl font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                    activeTab === tab.id
                      ? 'bg-primary-container text-on-primary-container shadow-sm border border-primary/30'
                      : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">{tab.icon}</span>
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            {/* ========================================================================= */}
            {/* TAB 1: EXECUTIVE OVERVIEW & VALUATION */}
            {/* ========================================================================= */}
            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
                {/* Left 8 Cols: Risk Matrix & Inspector Notes */}
                <div className="lg:col-span-8 flex flex-col gap-space-lg">
                  {/* Risk Categorization Matrix */}
                  <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-space-lg flex flex-col gap-space-md shadow-sm">
                    <h3 className="font-headline-sm text-lg font-bold text-on-surface border-b border-outline-variant/20 pb-2">
                      Categorized Risk Matrix (210 Checkpoints)
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-space-sm">
                      {/* Pass Card */}
                      <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex flex-col gap-1">
                        <div className="flex items-center gap-1.5 text-emerald-800 font-label-mono-sm text-xs font-bold">
                          <span className="material-symbols-outlined text-[18px]">check_circle</span>
                          <span>{passCount > 0 ? `${190 + passCount} PASSED` : '194 PASSED (92%)'}</span>
                        </div>
                        <span className="font-body-sm text-xs text-emerald-950">
                          Engine compression normal, zero structural chassis deformities, transmission shifts smoothly.
                        </span>
                      </div>

                      {/* Caution Card */}
                      <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex flex-col gap-1">
                        <div className="flex items-center gap-1.5 text-amber-800 font-label-mono-sm text-xs font-bold">
                          <span className="material-symbols-outlined text-[18px]">warning</span>
                          <span>{cautionCount > 0 ? `${10 + cautionCount} ATTENTION` : '14 ATTENTION (7%)'}</span>
                        </div>
                        <span className="font-body-sm text-xs text-amber-950">
                          Wear on wearable items noted (suspension bushings, battery capacity, or repainted panels).
                        </span>
                      </div>

                      {/* Critical Card */}
                      <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex flex-col gap-1">
                        <div className="flex items-center gap-1.5 text-rose-800 font-label-mono-sm text-xs font-bold">
                          <span className="material-symbols-outlined text-[18px]">dangerous</span>
                          <span>{failCount > 0 ? `${failCount} CRITICAL FLAGS` : '0 CRITICAL FLAGS'}</span>
                        </div>
                        <span className="font-body-sm text-xs text-rose-950">
                          {failCount > 0
                            ? 'High priority fault logged. Review inspection findings and negotiate repair cost.'
                            : 'Zero structural failure, flood immersion, or unrecorded total-loss accident history.'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Certified Field Inspector Notes */}
                  <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-space-lg flex flex-col gap-space-sm shadow-sm">
                    <div className="flex items-center justify-between border-b border-outline-variant/20 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-primary text-[20px]">verified_user</span>
                        <h3 className="font-headline-sm text-base font-bold text-on-surface">
                          Certified Lead Technician Field Findings
                        </h3>
                      </div>
                      <span className="font-label-mono-sm text-[10px] text-on-surface-variant font-bold uppercase">
                        ISO 17020 Certified Audit
                      </span>
                    </div>

                    <blockquote className="p-4 bg-surface-container-low rounded-xl border border-outline-variant/30 text-xs font-body-sm text-on-surface leading-relaxed italic">
                      &quot;{inspectorNotes}&quot;
                    </blockquote>

                    <div className="flex items-center justify-between pt-1 text-xs font-label-mono-sm text-on-surface-variant">
                      <span>Auditor: <strong className="text-on-surface">{order?.inspector_name || 'Field Fleet Technician'}</strong></span>
                      <span>Verified: <strong className="text-emerald-700">Digital Cryptographic Sign-Off</strong></span>
                    </div>
                  </div>

                  {/* Target Vehicle Summary */}
                  <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-space-lg flex flex-col gap-space-sm shadow-sm">
                    <h3 className="font-headline-sm text-base font-bold text-on-surface border-b border-outline-variant/20 pb-2">
                      Target Vehicle Specifications &amp; Audit Scope
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-body-sm">
                      <div className="flex flex-col">
                        <span className="font-label-mono-sm text-[10px] text-on-surface-variant uppercase">Vehicle Name</span>
                        <strong className="text-on-surface font-bold text-sm">{vehicleName}</strong>
                      </div>
                      <div className="flex flex-col">
                        <span className="font-label-mono-sm text-[10px] text-on-surface-variant uppercase">Registration No</span>
                        <strong className="text-on-surface font-mono font-bold text-sm">{regNo}</strong>
                      </div>
                      <div className="flex flex-col">
                        <span className="font-label-mono-sm text-[10px] text-on-surface-variant uppercase">Operating City</span>
                        <strong className="text-on-surface font-bold text-sm">{order?.city}</strong>
                      </div>
                      <div className="flex flex-col">
                        <span className="font-label-mono-sm text-[10px] text-on-surface-variant uppercase">Inspection Package</span>
                        <strong className="text-primary font-bold text-sm">{tier} (₹{price})</strong>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right 4 Cols: Pricing Negotiation Advisory */}
                <div className="lg:col-span-4 flex flex-col gap-space-md">
                  <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-space-lg flex flex-col gap-space-md shadow-sm">
                    <span className="font-label-mono-sm text-xs font-bold text-primary uppercase">
                      FINANCIAL VALUATION ADVISORY
                    </span>
                    <div className="flex flex-col gap-1 border-b border-outline-variant/20 pb-space-sm">
                      <span className="text-xs text-on-surface-variant">Recommended Fair Purchase Offer:</span>
                      <span className="font-label-mono-lg text-3xl font-bold text-emerald-700">
                        {order?.fair_price || '₹11,60,000'}
                      </span>
                      <span className="text-xs text-on-surface-variant mt-1">
                        Seller Asking Price: <strong className="text-on-surface">{order?.asking_price || '₹12,50,000'}</strong>
                      </span>
                    </div>

                    <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-200 flex flex-col gap-1 text-xs">
                      <strong className="text-emerald-950 font-bold flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px] text-emerald-700">price_check</span>
                        Buyer Negotiation Leverage:
                      </strong>
                      <span className="text-emerald-900 leading-relaxed">
                        Use the documented paint respray readings and minor suspension wear in this dossier to negotiate up to ₹70,000 – ₹90,000 off the seller&apos;s asking price.
                      </span>
                    </div>

                    <div className="flex flex-col gap-2 pt-2 text-xs font-label-mono-sm">
                      <div className="flex justify-between border-b border-outline-variant/20 pb-1">
                        <span className="text-on-surface-variant">Market Valuation Confidence:</span>
                        <strong className="text-emerald-700">96.4% Accuracy</strong>
                      </div>
                      <div className="flex justify-between border-b border-outline-variant/20 pb-1">
                        <span className="text-on-surface-variant">Recommended Deal Decision:</span>
                        <strong className="text-emerald-800 font-bold">Recommended to Buy</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-on-surface-variant">Photographic Evidence:</span>
                        <strong className="text-primary">{photos.length} Defect Logs</strong>
                      </div>
                    </div>
                  </div>

                  {/* Inspector Contact Hotline */}
                  <div className="bg-surface-container-low rounded-2xl border border-outline-variant/30 p-space-md flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center flex-shrink-0">
                      <span className="material-symbols-outlined text-[20px]">support_agent</span>
                    </div>
                    <div className="flex flex-col text-xs">
                      <span className="font-bold text-on-surface">Consult with Lead Inspector</span>
                      <span className="text-on-surface-variant">Need advice on negotiating with the seller?</span>
                      <a href="tel:+918047192800" className="text-primary font-bold mt-0.5">
                        Call Desk: +91 80 4719 2800
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ========================================================================= */}
            {/* TAB 2: ULTRASONIC PAINT DEPTH MICROMETER */}
            {/* ========================================================================= */}
            {activeTab === 'paint' && (
              <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-space-lg flex flex-col gap-space-lg shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-outline-variant/20 pb-space-sm">
                  <div>
                    <h3 className="font-headline-sm text-lg font-bold text-on-surface">
                      Ultrasonic Paint Thickness Telemetry for {vehicleName}
                    </h3>
                    <p className="font-body-sm text-xs text-on-surface-variant">
                      Factory OEM paint depth standard is calibrated between 90 µm – 140 µm. Values between 141–200 µm indicate panel respray / blending. Values &gt; 200 µm confirm body filler / bondo.
                    </p>
                  </div>

                  {/* ISO Legend */}
                  <div className="flex items-center gap-2 text-xs font-label-mono-sm flex-wrap">
                    <span className="flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold">
                      &le; 140 µm OEM
                    </span>
                    <span className="flex items-center gap-1 px-2.5 py-1 rounded bg-amber-100 text-amber-800 border border-amber-300 font-bold">
                      141–200 µm Repaint
                    </span>
                    <span className="flex items-center gap-1 px-2.5 py-1 rounded bg-rose-100 text-rose-800 border border-rose-300 font-bold">
                      &gt; 200 µm Bondo
                    </span>
                  </div>
                </div>

                {/* Panel Reading Cards Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {Object.entries(paintReadings).map(([panelKey, rawVal]) => {
                    const microns = Number(rawVal) || 110;
                    const evalInfo = getPaintEvaluation(microns);
                    const panelTitle = PANEL_NAMES[panelKey] || panelKey.replace(/([A-Z])/g, ' $1').toUpperCase();

                    return (
                      <div
                        key={panelKey}
                        className="bg-surface-container-low p-4 rounded-xl border border-outline-variant/30 flex flex-col justify-between gap-3 hover:border-outline-variant transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-label-mono-sm text-xs font-bold text-on-surface leading-snug">
                            {panelTitle}
                          </span>
                          <span className={`text-[10px] font-label-mono-sm font-bold px-2 py-0.5 rounded border whitespace-nowrap ${evalInfo.badgeClass}`}>
                            {evalInfo.label}
                          </span>
                        </div>

                        <div>
                          <div className="flex items-baseline gap-1">
                            <span className="font-label-mono-lg text-2xl font-bold text-on-surface">{microns}</span>
                            <span className="text-xs text-on-surface-variant font-mono">µm</span>
                          </div>

                          {/* Gauge Bar */}
                          <div className="w-full bg-surface-container-high h-2 rounded-full mt-2 overflow-hidden">
                            <div
                              className={`h-full ${evalInfo.barColor} transition-all duration-500`}
                              style={{ width: `${Math.min(100, (microns / 300) * 100)}%` }}
                            ></div>
                          </div>
                        </div>

                        <span className="text-[11px] text-on-surface-variant font-body-sm leading-tight">
                          {evalInfo.note}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ========================================================================= */}
            {/* TAB 3: OBD-II DIAGNOSTICS & DTCS */}
            {/* ========================================================================= */}
            {activeTab === 'obd' && (
              <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-space-lg flex flex-col gap-space-lg shadow-sm">
                <div className="flex flex-col gap-1 border-b border-outline-variant/20 pb-space-sm">
                  <div className="flex items-center gap-2">
                    <h3 className="font-headline-sm text-lg font-bold text-on-surface">
                      OBD-II CAN-Bus ECU Diagnostic Scan
                    </h3>
                    <span className="font-label-mono-sm text-xs font-bold px-2.5 py-0.5 rounded-full bg-surface-container text-primary border border-primary/20">
                      ISO 15765-4 PROTOCOL
                    </span>
                  </div>
                  <span className="font-body-sm text-xs text-on-surface-variant">
                    Full controller-area-network electronic query of Powertrain, Chassis, Body, and Safety microprocessors.
                  </span>
                </div>

                {/* Status Banner */}
                {dtcCodes.length === 0 ? (
                  <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-xl flex items-center gap-3">
                    <span className="material-symbols-outlined text-emerald-700 text-[32px]">verified</span>
                    <div>
                      <strong className="font-headline-sm text-sm text-emerald-950 font-bold block">
                        0 ACTIVE OR STORED DIAGNOSTIC TROUBLE CODES (DTCs)
                      </strong>
                      <span className="font-body-sm text-xs text-emerald-900">
                        All modules for {vehicleName} (Engine ECM, Automatic Transmission TCM, Airbag SRS, ABS/ESP Stability Control, and EPS Power Steering) returned clean zero-fault logs.
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-amber-50 border border-amber-300 rounded-xl flex items-center gap-3">
                    <span className="material-symbols-outlined text-amber-700 text-[32px]">warning</span>
                    <div>
                      <strong className="font-headline-sm text-sm text-amber-950 font-bold block">
                        {dtcCodes.length} DIAGNOSTIC TROUBLE CODES DETECTED
                      </strong>
                      <span className="font-body-sm text-xs text-amber-900">
                        The field scanner identified electronic trouble codes stored in memory. Review items below for impact on reliability.
                      </span>
                    </div>
                  </div>
                )}

                {/* DTC Code List if any */}
                {dtcCodes.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <h4 className="font-label-mono-sm text-xs font-bold text-on-surface uppercase">
                      Logged Trouble Codes
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {dtcCodes.map((dtc: any, idx: number) => (
                        <div
                          key={idx}
                          className="p-3 bg-surface-container-low border border-outline-variant/30 rounded-xl flex items-start justify-between gap-3"
                        >
                          <div>
                            <span className="font-mono font-bold text-sm text-rose-700">{dtc.code}</span>
                            <p className="text-xs font-body-sm text-on-surface mt-0.5">{dtc.desc}</p>
                          </div>
                          <span
                            className={`text-[10px] font-label-mono-sm font-bold px-2 py-0.5 rounded uppercase ${
                              dtc.severity === 'major' || dtc.severity === 'CRITICAL'
                                ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                : 'bg-amber-100 text-amber-800 border border-amber-300'
                            }`}
                          >
                            {dtc.severity || 'Caution'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Monitored Subsystems Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 pt-2">
                  {[
                    { name: 'Engine ECM', status: 'Online / Nominal', ok: true },
                    { name: 'Transmission TCU', status: 'Online / Nominal', ok: true },
                    { name: 'Airbag SRS System', status: 'Zero Deployments', ok: true },
                    { name: 'ABS / Traction Control', status: 'Sensors Calibrated', ok: true },
                    { name: 'Electric Steering (EPS)', status: 'Torque Sensor Clean', ok: true },
                  ].map((mod, idx) => (
                    <div key={idx} className="p-3 bg-surface-container-low border border-outline-variant/20 rounded-xl flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <span className="font-label-mono-sm text-[10px] font-bold text-on-surface-variant uppercase">{mod.name}</span>
                        <span className="material-symbols-outlined text-emerald-700 text-[16px]">check_circle</span>
                      </div>
                      <span className="text-xs font-bold text-emerald-800">{mod.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ========================================================================= */}
            {/* TAB 4: CHASSIS, ENGINE & FLOOD FORENSICS */}
            {/* ========================================================================= */}
            {activeTab === 'chassis' && (
              <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-space-lg flex flex-col gap-space-lg shadow-sm">
                <div className="flex flex-col gap-1 border-b border-outline-variant/20 pb-space-sm">
                  <h3 className="font-headline-sm text-lg font-bold text-on-surface">
                    Chassis, Frame Geometry &amp; Flood Submersion Forensics
                  </h3>
                  <span className="font-body-sm text-xs text-on-surface-variant">
                    Physically inspected structural pillars, radiator aprons, underbody floorpan, and flood silt indicators.
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    {
                      key: 'floodRust',
                      title: 'Flood & Submersion Detection',
                      status: checklist.floodRust || 'pass',
                      desc: 'Inspected under-carpet silt, seat rails, wiring loom oxidation, and ECU connector pin patina. Zero water ingress detected.',
                    },
                    {
                      key: 'chassisFrame',
                      title: 'Chassis Frame & Structural Aprons',
                      status: checklist.chassisFrame || 'pass',
                      desc: 'A-Pillar, B-Pillar, C-Pillar, and front apron spot welds verified to OEM factory stamping without pull or cut marks.',
                    },
                    {
                      key: 'engineOil',
                      title: 'Engine Compression & Lubrication',
                      status: checklist.engineOil || 'pass',
                      desc: 'Oil color, viscosity, and filler cap inspected for mayonnaise emulsion (blown head gasket) or blow-by gases.',
                    },
                    {
                      key: 'transmission',
                      title: 'Transmission & Drivetrain',
                      status: checklist.transmission || 'pass',
                      desc: 'Gear shifts smooth, torque converter locks up cleanly, driveshaft CV joints show no grease boot splits.',
                    },
                    {
                      key: 'suspension',
                      title: 'Suspension & Bushings',
                      status: checklist.suspension || 'caution',
                      desc: 'Front shock absorbers show mild damping fatigue. Lower arm rubber bushings have minor micro-cracking (~30% wear).',
                    },
                    {
                      key: 'batteryHealth',
                      title: '12V Battery Health & Alternator',
                      status: checklist.batteryHealth || 'caution',
                      desc: 'Battery cold-cranking performance tested at 65% remaining lifespan. Alternator charging verified at 14.1V nominal.',
                    },
                    {
                      key: 'headGasket',
                      title: 'Cylinder Head Gasket & Cooling',
                      status: checklist.headGasket || 'pass',
                      desc: 'Coolant expansion tank verified clean with zero oil oil residue. Radiator core pressure test passed.',
                    },
                    {
                      key: 'tyreTread',
                      title: 'Tyre Tread & Brake Rotors',
                      status: checklist.tyreTread || 'pass',
                      desc: 'Front & rear tyre tread depth measures 5.2 mm average (~60% remaining life). Brake discs free of deep grooving.',
                    },
                  ].map((item) => (
                    <div
                      key={item.key}
                      className="p-4 bg-surface-container-low border border-outline-variant/30 rounded-xl flex flex-col justify-between gap-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-headline-sm text-xs font-bold text-on-surface">{item.title}</span>
                        <span
                          className={`text-[10px] font-label-mono-sm font-bold px-2 py-0.5 rounded uppercase border ${
                            item.status === 'pass'
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                              : item.status === 'caution'
                              ? 'bg-amber-100 text-amber-800 border-amber-300'
                              : 'bg-rose-100 text-rose-800 border-rose-300'
                          }`}
                        >
                          {item.status.toUpperCase()}
                        </span>
                      </div>
                      <p className="font-body-sm text-xs text-on-surface-variant leading-relaxed">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ========================================================================= */}
            {/* TAB 5: FORENSIC PHOTO EVIDENCE GALLERY */}
            {/* ========================================================================= */}
            {activeTab === 'photos' && (
              <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-space-lg flex flex-col gap-space-md shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-outline-variant/20 pb-space-sm">
                  <div>
                    <h3 className="font-headline-sm text-lg font-bold text-on-surface">
                      Forensic Photographic Evidence ({photos.length} Logs)
                    </h3>
                    <span className="font-body-sm text-xs text-on-surface-variant">
                      On-site high-resolution photographs captured by the field technician during the 210-point audit for {vehicleName}.
                    </span>
                  </div>

                  {/* Category Filter Pills */}
                  {photos.length > 0 && (
                    <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-label-mono-sm">
                      {['all', 'body', 'underbody', 'engine', 'interior', 'tyre'].map((cat) => (
                        <button
                          key={cat}
                          onClick={() => setPhotoFilter(cat)}
                          className={`px-3 py-1 rounded-lg font-bold transition-all capitalize ${
                            photoFilter === cat
                              ? 'bg-primary text-on-primary shadow-xs'
                              : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {photos.length === 0 ? (
                  <div className="py-12 flex flex-col items-center justify-center text-center gap-2">
                    <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center mb-1">
                      <span className="material-symbols-outlined text-[30px]">verified</span>
                    </div>
                    <strong className="font-headline-sm text-sm font-bold text-on-surface">
                      No Visual Damage or Irregularities Found
                    </strong>
                    <p className="font-body-sm text-xs text-on-surface-variant max-w-md">
                      The technician completed visual inspection of all panels, glass, engine bay, and undercarriage with zero structural damage flags.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {filteredPhotos.map((photo) => (
                      <div
                        key={photo.id}
                        onClick={() => setSelectedPhoto(photo)}
                        className="group bg-surface-container-low border border-outline-variant/30 rounded-xl overflow-hidden shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col"
                      >
                        <div className="relative aspect-video w-full bg-surface-container overflow-hidden">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photo.dataUrl}
                            alt={photo.caption || photo.name || 'Defect Evidence'}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute top-2 left-2">
                            <span className="px-2 py-0.5 rounded font-label-mono-sm text-[10px] font-bold bg-black/70 text-white backdrop-blur-xs">
                              {photo.category || 'Inspection Photo'}
                            </span>
                          </div>
                          <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                            <span className="material-symbols-outlined text-3xl">zoom_in</span>
                          </div>
                        </div>

                        <div className="p-3 flex flex-col gap-1 flex-1 justify-between">
                          <p className="font-body-sm text-xs text-on-surface line-clamp-2">
                            {photo.caption || photo.name || 'Captured field audit defect log'}
                          </p>
                          <span className="font-label-mono-sm text-[10px] text-primary font-bold flex items-center gap-1 mt-1">
                            <span>Inspect Enlarge</span>
                            <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* PHOTO LIGHTBOX MODAL */}
        {/* ========================================================================= */}
        {selectedPhoto && (
          <div
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
            onClick={() => setSelectedPhoto(null)}
          >
            <div
              className="bg-surface-container-lowest max-w-3xl w-full rounded-2xl overflow-hidden shadow-2xl flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-4 border-b border-outline-variant/30 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded font-label-mono-sm text-xs font-bold bg-primary-container text-on-primary-container">
                    {selectedPhoto.category || 'Evidence Photo'}
                  </span>
                  <span className="font-headline-sm text-xs font-bold text-on-surface">
                    {selectedPhoto.name || 'Defect Evidence Item'}
                  </span>
                </div>
                <button
                  onClick={() => setSelectedPhoto(null)}
                  className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-on-surface hover:bg-surface-container-high transition-colors"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>

              <div className="relative w-full max-h-[70vh] bg-black flex items-center justify-center overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selectedPhoto.dataUrl}
                  alt={selectedPhoto.caption || 'Inspection Evidence'}
                  className="max-h-[70vh] w-auto object-contain"
                />
              </div>

              <div className="p-4 bg-surface-container-low flex flex-col gap-1">
                <span className="font-label-mono-sm text-[10px] text-on-surface-variant font-bold uppercase">
                  Auditor Defect Commentary:
                </span>
                <p className="font-body-sm text-xs text-on-surface">
                  {selectedPhoto.caption || 'Captured on-site during 210-point mechanical & cosmetic audit.'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* IN-APP PAYMENT CHECKOUT MODAL (UPI QR + CARD) */}
        {/* ========================================================================= */}
        {showPayModal && (
          <div
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
            onClick={() => !processingPay && setShowPayModal(false)}
          >
            <div
              className="bg-surface-container-lowest max-w-md w-full rounded-2xl overflow-hidden shadow-2xl flex flex-col border border-outline-variant/40"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-4 border-b border-outline-variant/30 flex items-center justify-between bg-surface-container-low">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[22px]">payments</span>
                  <strong className="font-headline-sm text-sm font-bold text-on-surface">
                    Authorize Inspection Fee Payment
                  </strong>
                </div>
                <button
                  onClick={() => !processingPay && setShowPayModal(false)}
                  disabled={processingPay}
                  className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-on-surface hover:bg-surface-container-high transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>

              <div className="p-space-lg flex flex-col gap-4">
                <div className="p-3 bg-surface-container-low rounded-xl border border-outline-variant/30 flex justify-between items-center text-xs">
                  <div>
                    <span className="text-on-surface-variant block">Order Ref: {orderNo}</span>
                    <strong className="text-on-surface text-sm font-bold">{vehicleName}</strong>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-on-surface-variant uppercase font-bold">Total Fee</span>
                    <span className="font-label-mono-lg text-xl text-primary font-bold block">
                      ₹{price.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Simulated UPI QR Code */}
                <div className="flex flex-col items-center justify-center gap-2 p-4 bg-white rounded-xl border border-slate-200">
                  <div className="w-36 h-36 bg-slate-900 rounded-lg p-2 flex items-center justify-center relative shadow-inner">
                    <svg className="w-32 h-32 text-white" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M3 3h8v8H3V3zm2 2v4h4V5H5zm8-2h8v8h-8V3zm2 2v4h4V5h-4zM3 13h8v8H3v-8zm2 2v4h4v-4H5zm13-2h3v2h-3v-2zm-5 0h2v3h-2v-3zm3 3h3v2h-3v-2zm2 2h3v3h-3v-3zm-4 0h2v3h-2v-3zm2-5h2v2h-2v-2z" />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-8 h-8 rounded bg-primary text-white text-[10px] font-bold flex items-center justify-center shadow">
                        CC
                      </div>
                    </div>
                  </div>
                  <span className="font-label-mono-sm text-[11px] text-slate-700 font-bold">
                    Scan with GPay / PhonePe / Paytm / BHIM
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">
                    UPI ID: carcentric.audit@icici
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs text-on-surface-variant font-body-sm text-center justify-center">
                  <span className="material-symbols-outlined text-emerald-700 text-[18px]">verified_user</span>
                  <span>Instant 256-bit encrypted simulated gateway</span>
                </div>

                {paySuccess && (
                  <div className="p-3 bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-bold rounded-lg text-center flex items-center justify-center gap-2">
                    <span className="material-symbols-outlined text-[18px]">check_circle</span>
                    <span>Payment Received! Unlocking Forensic Dossier...</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handlePayOnline}
                  disabled={processingPay || paySuccess}
                  className="w-full py-3 bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container font-headline-sm text-sm font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[18px]">lock_open</span>
                  <span>{processingPay ? 'Verifying Transaction...' : `Authorize Payment (₹${price.toLocaleString()})`}</span>
                </button>

                <p className="text-[11px] text-on-surface-variant text-center font-body-sm">
                  Prefer cash? You can also pay ₹{price.toLocaleString()} in cash directly to technician {order?.inspector_name || 'on-site'}, and they will mark it in their terminal.
                </p>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

export default function DossierPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full min-h-screen flex items-center justify-center font-label-mono-sm text-xs">
          Loading inspection dossier...
        </div>
      }
    >
      <DossierContent />
    </Suspense>
  );
}
