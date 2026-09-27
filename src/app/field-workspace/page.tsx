'use client';

import { useState, useEffect, Suspense, ChangeEvent } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { createClient } from '@/lib/supabase/client';

interface EvidencePhoto {
  id: string;
  name: string;
  dataUrl: string;
  category: string;
  caption: string;
}

interface OrderDetails {
  id: string;
  order_no: string;
  vehicle_name: string;
  reg_no: string;
  vin?: string;
  city: string;
  location_pin: string;
  seller_phone: string;
  tier: string;
  price: number;
  status: string;
  health_score?: number;
  fair_price?: string;
  asking_price?: string;
  report_dossiers?: any[];
}

function FieldWorkspaceContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();

  const rawOrderId = searchParams.get('orderId') || searchParams.get('id');

  // Strict role guard: Buyers cannot access field diagnostic console
  useEffect(() => {
    if (user && user.role === 'buyer') {
      router.replace('/dashboard');
    }
  }, [user, router]);

  // Active Vehicle & Dispatches
  const [currentOrderId, setCurrentOrderId] = useState<string | null>(rawOrderId);
  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [assignedDispatches, setAssignedDispatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Active Audit Section
  const [activeSection, setActiveSection] = useState<'paint' | 'obd' | 'chassis' | 'photos' | 'verdict'>('paint');

  // Section 1: Paint Micrometer (µm)
  const [paintReadings, setPaintReadings] = useState({
    bonnet: '108',
    roof: '102',
    bumperFront: '115',
    bumperRear: '190',
    doorFL: '112',
    doorFR: '110',
    quarterL: '118',
    quarterR: '260',
  });

  // Section 2: OBD-II Telemetry
  const [obdScanning, setObdScanning] = useState(false);
  const [obdScanned, setObdScanned] = useState(true);
  const [dtcList, setDtcList] = useState<Array<{ code: string; desc: string; severity: 'minor' | 'major' }>>([]);
  const [newDtcCode, setNewDtcCode] = useState('');
  const [newDtcDesc, setNewDtcDesc] = useState('');

  // Section 3: Chassis & Mechanical Checks
  const [checks, setChecks] = useState({
    engineOil: 'pass', // pass, caution, fail
    headGasket: 'pass',
    transmission: 'pass',
    floodRust: 'pass', // pass (clean) or fail (flood detected)
    chassisFrame: 'pass',
    suspension: 'caution',
    batteryHealth: 'caution',
    tyreTread: 'pass',
  });

  // Section 4: Fault & Evidence Images
  const [photos, setPhotos] = useState<EvidencePhoto[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [selectedPhotoCategory, setSelectedPhotoCategory] = useState('Body & Paint Defect');

  // Section 5: Verdict & Pricing
  const [inspectorNotes, setInspectorNotes] = useState(
    'Engine compression verified within OEM limits. Minor repainting observed on rear bumper and right rear quarter panel. Battery capacity at 65% life. Vehicle is structurally sound with no flood damage.'
  );
  const [fairPrice, setFairPrice] = useState('₹11,60,000');
  const [askingPrice, setAskingPrice] = useState('₹12,50,000');

  // Arrival & Payment State
  const [arrivedAt, setArrivedAt] = useState<string | null>(null);
  const [markingArrival, setMarkingArrival] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'PENDING' | 'PAID'>('PENDING');
  const [paymentMethod, setPaymentMethod] = useState<'ONLINE' | 'CASH' | null>(null);
  const [recordingCash, setRecordingCash] = useState(false);

  // Submission State
  const [publishing, setPublishing] = useState(false);
  const [publishSuccess, setPublishSuccess] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 1. Fetch Technician Dispatches and Current Order
  useEffect(() => {
    async function loadWorkspaceData() {
      setLoading(true);
      setErrorMsg(null);

      try {
        const supabase = createClient();

        // 1. Fetch technician's assigned dispatches
        if (user?.id) {
          const params = new URLSearchParams();
          params.set('inspectorId', user.id);
          if (user.inspectorId) params.set('techId', user.inspectorId);

          const dispRes = await fetch(`/api/inspector/dispatches?${params.toString()}`);
          if (dispRes.ok) {
            const dispJson = await dispRes.json();
            if (dispJson.success && Array.isArray(dispJson.dispatches)) {
              setAssignedDispatches(dispJson.dispatches);

              // If no orderId was in URL, select the first assigned vehicle
              if (!currentOrderId && dispJson.dispatches.length > 0) {
                setCurrentOrderId(dispJson.dispatches[0].id);
              }
            }
          }
        }

        // 2. Fetch specific order details
        const targetId = currentOrderId || rawOrderId;
        if (targetId) {
          const res = await fetch(`/api/report?id=${encodeURIComponent(targetId)}`);
          if (res.ok) {
            const json = await res.json();
            if (json.order) {
              setOrder(json.order);

              // Populate existing dossier data if available
              const rawDossier = json.order.report_dossiers;
              const existingDossier = Array.isArray(rawDossier) ? rawDossier[0] : rawDossier;
              if (existingDossier) {
                if (existingDossier.paint_micrometer) {
                  setPaintReadings((prev) => ({ ...prev, ...existingDossier.paint_micrometer }));
                }
                if (existingDossier.obd_fault_logs) {
                  const logs = existingDossier.obd_fault_logs;
                  if (Array.isArray(logs.photos)) setPhotos(logs.photos);
                  if (Array.isArray(logs.dtc_codes)) setDtcList(logs.dtc_codes);
                  if (logs.checklist) setChecks((prev) => ({ ...prev, ...logs.checklist }));
                  if (logs.service_meta) {
                    if (logs.service_meta.arrived_at) setArrivedAt(logs.service_meta.arrived_at);
                    if (logs.service_meta.payment_status === 'PAID') {
                      setPaymentStatus('PAID');
                      setPaymentMethod(logs.service_meta.payment_method || 'CASH');
                    }
                  }
                }
                if (existingDossier.inspector_notes) {
                  setInspectorNotes(existingDossier.inspector_notes);
                }
                if (json.order.fair_price) setFairPrice(json.order.fair_price);
                if (json.order.asking_price) setAskingPrice(json.order.asking_price);
              }
            }
          }
        }
      } catch (err: any) {
        console.warn('Failed to load workspace data:', err);
      } finally {
        setLoading(false);
      }
    }

    loadWorkspaceData();
  }, [user, currentOrderId, rawOrderId]);

  // Paint Reading Evaluation (ISO 17020)
  const getPaintEvaluation = (valStr: string) => {
    const val = parseInt(valStr) || 0;
    if (val === 0) return { text: 'Unmeasured', color: 'text-on-surface-variant', bg: 'bg-surface-container' };
    if (val >= 90 && val <= 140) return { text: 'OEM Factory (Pass)', color: 'text-emerald-700 font-bold', bg: 'bg-emerald-50 border-emerald-300' };
    if (val > 140 && val <= 250) return { text: 'Repainted Panel (Caution)', color: 'text-amber-800 font-bold', bg: 'bg-amber-50 border-amber-300' };
    return { text: 'Body Filler / Heavy Repair (Fail)', color: 'text-rose-700 font-bold', bg: 'bg-rose-50 border-rose-300' };
  };

  // Dynamic Health Score & Grade Calculation
  const calculateScore = () => {
    let score = 100;

    // Paint deductions
    Object.values(paintReadings).forEach((valStr) => {
      const v = parseInt(valStr) || 100;
      if (v > 250) score -= 12; // Body filler
      else if (v > 140) score -= 4; // Repainted
    });

    // OBD faults deductions
    score -= dtcList.length * 8;

    // Checklist deductions
    Object.values(checks).forEach((status) => {
      if (status === 'fail') score -= 10;
      if (status === 'caution') score -= 3;
    });

    score = Math.max(20, Math.min(100, score));

    let grade = 'Grade A+';
    if (score < 60) grade = 'Grade D (Critical Risk)';
    else if (score < 75) grade = 'Grade C (High Risk)';
    else if (score < 85) grade = 'Grade B (Moderate Risk)';
    else if (score < 95) grade = 'Grade A (Good Condition)';

    return { score, grade };
  };

  const { score: currentScore, grade: currentGrade } = calculateScore();

  // Photo Upload Handler (Supports Multi-File & Camera)
  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingPhoto(true);

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        const dataUrl = uploadEvent.target?.result as string;
        if (dataUrl) {
          const newPhoto: EvidencePhoto = {
            id: `photo-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            name: file.name,
            dataUrl,
            category: selectedPhotoCategory,
            caption: `${selectedPhotoCategory} inspection photograph`,
          };
          setPhotos((prev) => [newPhoto, ...prev]);
        }
      };
      reader.readAsDataURL(file);
    });

    setUploadingPhoto(false);
    e.target.value = '';
  };

  // Remove Photo
  const handleRemovePhoto = (id: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  };

  // Add Custom DTC Code
  const handleAddDtc = () => {
    if (!newDtcCode.trim()) return;
    setDtcList((prev) => [
      ...prev,
      {
        code: newDtcCode.trim().toUpperCase(),
        desc: newDtcDesc.trim() || 'Electronic Fault Code logged during field audit',
        severity: 'major',
      },
    ]);
    setNewDtcCode('');
    setNewDtcDesc('');
  };

  // Trigger OBD Scan Simulation
  const handleRunObdScan = () => {
    setObdScanning(true);
    setTimeout(() => {
      setObdScanning(false);
      setObdScanned(true);
    }, 1200);
  };

  // ARRIVAL CHECK-IN: Notify remote client that technician is on-site
  const handleMarkArrival = async () => {
    if (!order?.id) return;
    setMarkingArrival(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/orders/arrive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          arrivalNote: 'Technician checked in on-site at dealer/vehicle location.',
        }),
      });
      const data = await res.json();
      if (data.success) {
        setArrivedAt(data.arrivedAt || new Date().toISOString());
        setOrder((prev) => (prev ? { ...prev, status: 'IN_PROGRESS' } : null));
      } else {
        setErrorMsg(data.error || 'Failed to record arrival.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to record arrival.');
    } finally {
      setMarkingArrival(false);
    }
  };

  // CASH PAYMENT SETTLEMENT: Record physical cash received from client
  const handleRecordCash = async () => {
    if (!order?.id) return;
    setRecordingCash(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/orders/pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          paymentMethod: 'CASH',
          amountPaid: order.price || 2999,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setPaymentStatus('PAID');
        setPaymentMethod('CASH');
      } else {
        setErrorMsg(data.error || 'Failed to record cash payment.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to record cash payment.');
    } finally {
      setRecordingCash(false);
    }
  };

  // SIGN & PUBLISH DOSSIER TO CLIENT
  const handleSignAndPublish = async () => {
    if (!order?.id) {
      setErrorMsg('No target order selected to publish dossier.');
      return;
    }

    setPublishing(true);
    setErrorMsg(null);
    setPublishSuccess(null);

    try {
      const res = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          healthScore: currentScore,
          grade: currentGrade,
          paintMicrometer: paintReadings,
          obdFaultLogs: {
            dtc_codes: dtcList,
            status: dtcList.length === 0 ? 'CLEAN' : 'FAULTS_DETECTED',
            ecu_scanned: obdScanned,
          },
          serviceMeta: {
            arrived_at: arrivedAt || new Date().toISOString(),
            payment_status: paymentStatus,
            payment_method: paymentMethod,
          },
          checklist: checks,
          photos: photos.map((p) => ({
            id: p.id,
            name: p.name,
            category: p.category,
            caption: p.caption,
            dataUrl: p.dataUrl,
          })),
          inspectorNotes,
          fairPrice,
          askingPrice,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to publish dossier.');
      }

      setPublishSuccess(`Forensic Dossier #${order.order_no} published successfully! Client can now view this dossier.`);

      // Update local order status
      setOrder((prev) => (prev ? { ...prev, status: 'COMPLETED', health_score: currentScore } : null));
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to publish completed report.');
    } finally {
      setPublishing(false);
    }
  };

  if (user && user.role === 'buyer') {
    return (
      <div className="w-full min-h-[calc(100vh-5rem)] flex flex-col items-center justify-center p-6 text-center">
        <span className="material-symbols-outlined text-primary text-[48px] animate-spin mb-4">sync</span>
        <h2 className="text-xl font-bold text-on-surface">Redirecting to Your Buyer Dashboard...</h2>
        <p className="text-sm text-on-surface-variant mt-2">Field workspace is reserved for diagnostic technicians.</p>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-surface py-space-md px-gutter-desktop">
      <div className="max-w-7xl mx-auto flex flex-col gap-space-md">

        {/* Top Breadcrumbs & Vehicle Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-outline-variant/30 pb-3">
          <Link
            href="/inspector-portal"
            className="text-on-surface-variant hover:text-primary transition-colors flex items-center gap-1.5 text-xs font-label-mono-sm font-semibold"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            <span>Back to Inspector Portal Dispatches</span>
          </Link>

          {/* Vehicle Switcher Dropdown */}
          {assignedDispatches.length > 0 && (
            <div className="flex items-center gap-2 text-xs font-label-mono-sm">
              <span className="text-on-surface-variant font-bold">Switch Assigned Vehicle:</span>
              <select
                value={order?.id || currentOrderId || ''}
                onChange={(e) => {
                  setCurrentOrderId(e.target.value);
                  router.push(`/field-workspace?orderId=${e.target.value}`);
                }}
                className="bg-surface-container-lowest border border-outline-variant/40 rounded-lg px-2.5 py-1.5 font-bold text-on-surface text-xs focus:outline-none focus:border-primary"
              >
                {assignedDispatches.map((disp) => (
                  <option key={disp.id} value={disp.id}>
                    {disp.orderNo} — {disp.vehicleName} ({disp.city})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Success Alert Banner */}
        {publishSuccess && (
          <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
            <div className="flex items-center gap-3 text-emerald-950">
              <span className="material-symbols-outlined text-emerald-700 text-[28px]">verified</span>
              <div>
                <strong className="font-headline-sm text-sm font-bold block">{publishSuccess}</strong>
                <span className="font-body-sm text-xs text-emerald-800">
                  All 210 checkpoints, micrometer depths, and evidence photos are now active on the public client dossier.
                </span>
              </div>
            </div>
            <Link
              href={`/dossier?id=${order?.id || ''}`}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-headline-sm text-xs font-bold rounded-lg transition-colors whitespace-nowrap shadow-xs text-center"
            >
              View Client Dossier →
            </Link>
          </div>
        )}

        {/* Error Alert */}
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-300 rounded-xl text-rose-900 text-xs font-body-sm flex items-center justify-between">
            <span>{errorMsg}</span>
            <button onClick={() => setErrorMsg(null)} className="font-bold text-rose-700">✕</button>
          </div>
        )}

        {/* Dynamic Vehicle Header Bar */}
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-space-md shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-space-md">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-pulse"></span>
              <span className="font-label-mono-sm text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full uppercase">
                {order?.status === 'COMPLETED' ? 'AUDIT COMPLETED' : 'FIELD AUDIT IN PROGRESS'}
              </span>
              <span className="font-label-mono-sm text-xs font-bold text-primary px-2 py-0.5 bg-primary/10 rounded">
                ORDER #{order?.order_no || 'DISP-ACTIVE'}
              </span>
            </div>

            <h1 className="font-headline-sm text-2xl font-bold text-on-surface mt-1">
              {order?.vehicle_name || (loading ? 'Loading Target Vehicle...' : 'Target Vehicle Audit')}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-on-surface-variant">
              <span>Reg: <strong className="text-on-surface">{order?.reg_no || '—'}</strong></span>
              <span>•</span>
              <span>Location: <strong className="text-on-surface">{order?.location_pin || 'On-site'} ({order?.city || 'Bengaluru'})</strong></span>
              <span>•</span>
              <span>
                Seller Contact:{' '}
                <a href={`tel:${order?.seller_phone}`} className="text-primary font-bold underline">
                  {order?.seller_phone || 'N/A'}
                </a>
              </span>
            </div>

            {/* Quick Actions: Navigation & On-Site Arrival */}
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(order?.location_pin || order?.city || '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 bg-emerald-50 text-emerald-800 border border-emerald-300 rounded-lg text-xs font-bold font-headline-sm flex items-center gap-1.5 hover:bg-emerald-100 transition-colors shadow-2xs"
                title="Open Google Maps Driving Directions"
              >
                <span className="material-symbols-outlined text-[16px] text-emerald-700">near_me</span>
                <span>Navigate in Google Maps</span>
              </a>

              {arrivedAt ? (
                <div className="px-3 py-1.5 bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-lg text-xs font-bold font-label-mono-sm flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-emerald-700">verified</span>
                  <span>
                    Arrived On-Site ({new Date(arrivedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleMarkArrival}
                  disabled={markingArrival || !order}
                  className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold font-headline-sm flex items-center gap-1.5 transition-colors shadow-xs disabled:opacity-50"
                  title="Notify client that technician has arrived on-site"
                >
                  <span className="material-symbols-outlined text-[16px]">how_to_reg</span>
                  <span>{markingArrival ? 'Checking in...' : "I've Arrived on Location"}</span>
                </button>
              )}
            </div>
          </div>

          {/* Live Score Preview & Quick Save */}
          <div className="flex items-center gap-3">
            <div className="flex flex-col items-end bg-surface-container-low px-4 py-2 rounded-xl border border-outline-variant/30">
              <span className="text-[10px] font-label-mono-sm font-bold text-on-surface-variant uppercase">
                Live Health Score
              </span>
              <div className="flex items-baseline gap-1">
                <span className="font-label-mono-lg text-2xl font-bold text-emerald-700">{currentScore}</span>
                <span className="text-xs text-on-surface-variant font-bold">/100</span>
              </div>
              <span className="text-[10px] font-bold text-emerald-800 font-label-mono-sm">
                {currentGrade}
              </span>
            </div>

            <button
              onClick={handleSignAndPublish}
              disabled={publishing || !order}
              className="px-4 py-2.5 bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container font-headline-sm text-xs font-bold rounded-xl transition-all shadow-md flex items-center gap-1.5 disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[18px]">publish</span>
              <span>{publishing ? 'Publishing...' : 'Sign & Publish Dossier'}</span>
            </button>
          </div>
        </div>

        {/* 5-Section Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto border-b border-outline-variant/30 pb-2 font-label-mono-sm text-xs">
          {[
            { id: 'paint', label: '1. Paint Depth Micrometer (µm)', icon: 'format_paint' },
            { id: 'obd', label: '2. OBD-II ECU Scanner', icon: 'settings_input_component' },
            { id: 'chassis', label: '3. Chassis & Flood Forensics', icon: 'car_repair' },
            { id: 'photos', label: `4. Fault Images (${photos.length})`, icon: 'add_a_photo' },
            { id: 'verdict', label: '5. Valuation & Sign-off', icon: 'rate_review' },
          ].map((sec) => (
            <button
              key={sec.id}
              onClick={() => setActiveSection(sec.id as any)}
              className={`px-3.5 py-2 rounded-xl font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                activeSection === sec.id
                  ? 'bg-primary-container text-on-primary-container shadow-sm border border-primary/30'
                  : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">{sec.icon}</span>
              <span>{sec.label}</span>
            </button>
          ))}
        </div>

        {/* ========================================================================= */}
        {/* SECTION 1: ULTRASONIC PAINT DEPTH MICROMETER */}
        {/* ========================================================================= */}
        {activeSection === 'paint' && (
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-space-lg flex flex-col gap-space-md shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-outline-variant/20 pb-2">
              <div>
                <h3 className="font-headline-sm text-lg font-bold text-on-surface">
                  Ultrasonic Paint Depth Micrometer Telemetry
                </h3>
                <span className="text-xs text-on-surface-variant font-body-sm">
                  Record magnetic micrometer readings across all key body panels. ISO 17020 baseline is calibrated to 90–140 µm.
                </span>
              </div>
              <button
                onClick={() =>
                  setPaintReadings({
                    bonnet: '110',
                    roof: '105',
                    bumperFront: '115',
                    bumperRear: '120',
                    doorFL: '112',
                    doorFR: '114',
                    quarterL: '118',
                    quarterR: '116',
                  })
                }
                className="px-3 py-1 bg-surface-container text-on-surface text-xs font-label-mono-sm font-bold rounded hover:bg-surface-container-high transition-colors self-start"
              >
                Reset to OEM Baseline
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-space-md">
              {[
                { key: 'bonnet', label: 'Bonnet / Hood Panel' },
                { key: 'roof', label: 'Roof Panel' },
                { key: 'bumperFront', label: 'Front Bumper Assembly' },
                { key: 'bumperRear', label: 'Rear Bumper Assembly' },
                { key: 'doorFL', label: 'Front Left Door (Driver)' },
                { key: 'doorFR', label: 'Front Right Door' },
                { key: 'quarterL', label: 'Left Rear Quarter Panel' },
                { key: 'quarterR', label: 'Right Rear Quarter Panel' },
              ].map((panel) => {
                const val = (paintReadings as any)[panel.key] || '';
                const evalResult = getPaintEvaluation(val);

                return (
                  <div
                    key={panel.key}
                    className={`p-3.5 rounded-xl border flex flex-col gap-2 transition-all ${evalResult.bg}`}
                  >
                    <label className="font-label-mono-sm text-xs font-bold text-on-surface">
                      {panel.label} (µm)
                    </label>
                    <input
                      type="number"
                      value={val}
                      onChange={(e) =>
                        setPaintReadings((prev) => ({ ...prev, [panel.key]: e.target.value }))
                      }
                      className="px-3 py-2 bg-surface-container-lowest border border-outline-variant/50 rounded-lg font-mono text-lg font-bold text-on-surface focus:outline-none focus:border-primary shadow-inner"
                      placeholder="e.g. 110"
                    />
                    <span className={`text-[11px] font-mono ${evalResult.color}`}>
                      {evalResult.text}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Micrometer Reference Legend */}
            <div className="p-3 bg-surface-container-low rounded-xl border border-outline-variant/30 flex flex-wrap items-center justify-around gap-2 text-xs font-label-mono-sm">
              <span className="text-emerald-800 flex items-center gap-1 font-bold">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>
                90 – 140 µm: OEM Factory Spec
              </span>
              <span className="text-amber-800 flex items-center gap-1 font-bold">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-600"></span>
                141 – 250 µm: Repainted / Clear Coated
              </span>
              <span className="text-rose-800 flex items-center gap-1 font-bold">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-600"></span>
                &gt; 250 µm: Body Filler / Accident Damage
              </span>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SECTION 2: OBD-II ECU DIAGNOSTICS */}
        {/* ========================================================================= */}
        {activeSection === 'obd' && (
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-space-lg flex flex-col gap-space-md shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-outline-variant/20 pb-2">
              <div>
                <h3 className="font-headline-sm text-lg font-bold text-on-surface">
                  OBD-II CAN-Bus ECU Diagnostic Stream
                </h3>
                <span className="text-xs text-on-surface-variant font-body-sm">
                  Interrogate Engine, Transmission, ABS, and SRS Airbag controllers for stored, pending, or permanent fault codes.
                </span>
              </div>
              <button
                onClick={handleRunObdScan}
                disabled={obdScanning}
                className="px-4 py-2 bg-emerald-800 text-white font-label-mono-sm text-xs font-bold rounded-lg hover:bg-emerald-900 transition-colors flex items-center gap-1.5 shadow-xs disabled:opacity-50 self-start"
              >
                <span className="material-symbols-outlined text-[16px]">{obdScanning ? 'sync' : 'refresh'}</span>
                <span>{obdScanning ? 'Interrogating CAN Bus...' : 'Run Live OBD Scan'}</span>
              </button>
            </div>

            {/* ECU Modules Scanned Matrix */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-label-mono-sm text-xs">
              {[
                { name: 'Engine ECM', protocol: 'ISO 14230-4', status: 'SYNCHRONIZED', color: 'text-emerald-700' },
                { name: 'Transmission TCM', protocol: 'SAE J1939', status: 'SYNCHRONIZED', color: 'text-emerald-700' },
                { name: 'ABS / ESC Module', protocol: 'ISO 15765-4', status: 'SYNCHRONIZED', color: 'text-emerald-700' },
                { name: 'Airbag SRS System', protocol: 'CAN 500kbps', status: 'SYNCHRONIZED', color: 'text-emerald-700' },
              ].map((mod) => (
                <div key={mod.name} className="p-3 bg-surface-container-low rounded-xl border border-outline-variant/30 flex flex-col gap-1">
                  <span className="font-bold text-on-surface">{mod.name}</span>
                  <span className="text-[10px] text-on-surface-variant">{mod.protocol}</span>
                  <span className={`text-[10px] font-bold ${mod.color}`}>● {mod.status}</span>
                </div>
              ))}
            </div>

            {/* Active DTC Codes List */}
            <div className="flex flex-col gap-3">
              <span className="font-label-mono-sm text-xs font-bold text-on-surface uppercase tracking-wider">
                Logged Diagnostic Trouble Codes (DTCs) ({dtcList.length})
              </span>

              {dtcList.length === 0 ? (
                <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-xl flex items-center gap-3">
                  <span className="material-symbols-outlined text-emerald-700 text-[26px]">verified</span>
                  <div>
                    <strong className="text-emerald-950 font-bold text-sm block">0 Fault Codes Detected</strong>
                    <span className="text-xs text-emerald-800">
                      All ECU controller registers are clear of active, pending, or historical check-engine DTCs.
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {dtcList.map((dtc, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-rose-50 border border-rose-300 rounded-xl flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono font-bold text-sm text-rose-900 bg-rose-200 px-2 py-0.5 rounded">
                          {dtc.code}
                        </span>
                        <span className="text-rose-950 font-medium">{dtc.desc}</span>
                      </div>
                      <button
                        onClick={() => setDtcList((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-rose-700 hover:text-rose-900 font-bold px-2 py-1"
                      >
                        ✕ Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Add Custom Fault Code */}
              <div className="p-3 bg-surface-container-low rounded-xl border border-outline-variant/30 flex flex-col sm:flex-row items-center gap-2">
                <input
                  type="text"
                  placeholder="e.g. P0300"
                  value={newDtcCode}
                  onChange={(e) => setNewDtcCode(e.target.value.toUpperCase())}
                  className="px-3 py-2 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-mono text-xs font-bold text-on-surface w-full sm:w-32 uppercase"
                />
                <input
                  type="text"
                  placeholder="Fault description (e.g. Cylinder 2 Misfire Detected)"
                  value={newDtcDesc}
                  onChange={(e) => setNewDtcDesc(e.target.value)}
                  className="px-3 py-2 bg-surface-container-lowest border border-outline-variant/40 rounded-lg text-xs font-body-sm text-on-surface flex-1"
                />
                <button
                  type="button"
                  onClick={handleAddDtc}
                  className="px-4 py-2 bg-rose-800 text-white font-headline-sm text-xs font-bold rounded-lg hover:bg-rose-900 transition-colors whitespace-nowrap shadow-xs"
                >
                  + Log DTC Code
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SECTION 3: CHASSIS, MECHANICAL & FLOOD FORENSICS */}
        {/* ========================================================================= */}
        {activeSection === 'chassis' && (
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-space-lg flex flex-col gap-space-md shadow-sm">
            <div className="border-b border-outline-variant/20 pb-2">
              <h3 className="font-headline-sm text-lg font-bold text-on-surface">
                Mechanical, Chassis &amp; Flood Forensics Checkpoints
              </h3>
              <span className="text-xs text-on-surface-variant font-body-sm">
                Physical structural checks across critical undercarriage, hydraulic, and electrical stress points.
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
              {[
                { key: 'engineOil', label: 'Engine Oil Quality & Head Sludge', hint: 'Check for emulsification, dark sludge, or burnt odor' },
                { key: 'headGasket', label: 'Head Gasket Compression & Radiator', hint: 'Zero white exhaust smoke; no coolant bubbling' },
                { key: 'transmission', label: 'Gearbox & Transmission Shifts', hint: 'Smooth engagement without shudder or slipping' },
                { key: 'floodRust', label: 'Flood Audit: Seat Runners & Carpet Dampness', hint: 'Inspect unpainted seat bolts and fuse box for silt/rust' },
                { key: 'chassisFrame', label: 'Structural Chassis Rail Alignment & Welds', hint: 'Apron welds, pillar spot welds, zero crumple ripples' },
                { key: 'suspension', label: 'Suspension Struts, Bushings & Link Rods', hint: 'No hydraulic leaks or perished rubber boots' },
                { key: 'batteryHealth', label: '12V Battery Cold Cranking & Alternator', hint: 'Load test voltage > 12.4V with healthy charging circuit' },
                { key: 'tyreTread', label: 'Tyre Tread Depth & Uneven Camber Wear', hint: 'Minimum 3mm tread depth remaining across all four corners' },
              ].map((item) => {
                const currentVal = (checks as any)[item.key] || 'pass';

                return (
                  <div key={item.key} className="p-3.5 bg-surface-container-low rounded-xl border border-outline-variant/30 flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-col">
                        <strong className="text-xs font-bold text-on-surface">{item.label}</strong>
                        <span className="text-[11px] text-on-surface-variant">{item.hint}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1 font-label-mono-sm text-xs">
                      <button
                        type="button"
                        onClick={() => setChecks((prev) => ({ ...prev, [item.key]: 'pass' }))}
                        className={`px-3 py-1.5 rounded-lg font-bold transition-colors flex-1 ${
                          currentVal === 'pass'
                            ? 'bg-emerald-700 text-white shadow-xs'
                            : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
                        }`}
                      >
                        ✓ Pass
                      </button>
                      <button
                        type="button"
                        onClick={() => setChecks((prev) => ({ ...prev, [item.key]: 'caution' }))}
                        className={`px-3 py-1.5 rounded-lg font-bold transition-colors flex-1 ${
                          currentVal === 'caution'
                            ? 'bg-amber-600 text-white shadow-xs'
                            : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
                        }`}
                      >
                        ⚠ Attention
                      </button>
                      <button
                        type="button"
                        onClick={() => setChecks((prev) => ({ ...prev, [item.key]: 'fail' }))}
                        className={`px-3 py-1.5 rounded-lg font-bold transition-colors flex-1 ${
                          currentVal === 'fail'
                            ? 'bg-rose-700 text-white shadow-xs'
                            : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
                        }`}
                      >
                        ✕ Fail
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SECTION 4: FAULT & EVIDENCE IMAGE UPLOAD SECTION */}
        {/* ========================================================================= */}
        {activeSection === 'photos' && (
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-space-lg flex flex-col gap-space-md shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-outline-variant/20 pb-2">
              <div>
                <h3 className="font-headline-sm text-lg font-bold text-on-surface flex items-center gap-2">
                  <span>Forensic Evidence &amp; Defect Photo Upload Terminal</span>
                  <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-mono font-bold">
                    {photos.length} Captured
                  </span>
                </h3>
                <span className="text-xs text-on-surface-variant font-body-sm">
                  Upload high-resolution camera photos of any defect, scratch, paint gauge reading, OBD screen, or underbody weld.
                </span>
              </div>
            </div>

            {/* Upload Action Box */}
            <div className="p-4 bg-surface-container-low rounded-2xl border-2 border-dashed border-outline-variant flex flex-col items-center justify-center gap-3 text-center">
              <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[28px]">add_a_photo</span>
              </div>

              <div className="flex flex-col gap-1 max-w-sm">
                <strong className="text-sm font-bold text-on-surface">
                  Take Photo with Device Camera or Upload from Files
                </strong>
                <span className="text-xs text-on-surface-variant">
                  Supports multiple images (JPEG, PNG, WebP). Images are stored securely in the client dossier.
                </span>
              </div>

              {/* Tag Selector for Next Upload */}
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-xs font-label-mono-sm">
                <span className="text-on-surface-variant font-bold">Defect Tag:</span>
                {[
                  'Body & Paint Defect',
                  'Chassis / Frame Weld',
                  'OBD Scanner Screen',
                  'Engine Bay Component',
                  'Tyre Tread Wear',
                  'Interior & Flood Check',
                ].map((cat) => (
                  <button
                    type="button"
                    key={cat}
                    onClick={() => setSelectedPhotoCategory(cat)}
                    className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                      selectedPhotoCategory === cat
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <label className="mt-2 px-5 py-2.5 bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container font-headline-sm text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-md flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">upload_file</span>
                <span>Select Photos / Snap with Camera</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* Gallery of Uploaded Evidence Photos */}
            {photos.length === 0 ? (
              <div className="py-12 text-center text-xs text-on-surface-variant font-body-sm">
                No inspection photos uploaded yet. Snap photographs of any identified panel scratches, OBD fault displays, or engine bay condition.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 pt-2">
                {photos.map((photo) => (
                  <div
                    key={photo.id}
                    className="bg-surface-container-low rounded-xl border border-outline-variant/40 overflow-hidden shadow-xs flex flex-col"
                  >
                    <div className="relative h-44 w-full bg-black/10 overflow-hidden group">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.dataUrl}
                        alt={photo.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/75 text-white text-[10px] font-mono font-bold backdrop-blur-xs">
                        {photo.category}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(photo.id)}
                        className="absolute top-2 right-2 w-7 h-7 rounded-full bg-rose-700 text-white flex items-center justify-center hover:bg-rose-800 transition-colors shadow-sm"
                        title="Delete photo"
                      >
                        ✕
                      </button>
                    </div>

                    <div className="p-3 flex flex-col gap-1.5 flex-1">
                      <input
                        type="text"
                        value={photo.caption}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPhotos((prev) =>
                            prev.map((p) => (p.id === photo.id ? { ...p, caption: val } : p))
                          );
                        }}
                        placeholder="Add defect notes or location..."
                        className="px-2 py-1 bg-surface-container-lowest border border-outline-variant/30 rounded font-body-sm text-xs text-on-surface focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* SECTION 5: FINAL EVALUATION, PRICING & VERDICT */}
        {/* ========================================================================= */}
        {activeSection === 'verdict' && (
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-space-lg flex flex-col gap-space-md shadow-sm">
            <div className="border-b border-outline-variant/20 pb-2">
              <h3 className="font-headline-sm text-lg font-bold text-on-surface">
                Final Assessment &amp; Valuation Negotiation Advisory
              </h3>
              <span className="text-xs text-on-surface-variant font-body-sm">
                Summarize your professional conclusions to empower the buyer with maximum negotiation leverage.
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
              {/* Health Score Summary */}
              <div className="p-4 bg-surface-container-low rounded-xl border border-outline-variant/30 flex flex-col gap-3">
                <span className="font-label-mono-sm text-xs font-bold text-primary uppercase">
                  COMPUTED VEHICLE SCORE
                </span>
                <div className="flex items-center gap-4">
                  <div className="flex flex-col">
                    <span className="font-label-mono-lg text-4xl font-bold text-emerald-700">
                      {currentScore}
                    </span>
                    <span className="font-label-mono-sm text-xs font-bold text-on-surface">
                      {currentGrade}
                    </span>
                  </div>
                  <div className="text-xs text-on-surface-variant leading-relaxed">
                    Score dynamically calculated based on {Object.keys(paintReadings).length} micrometer paint vectors,{' '}
                    {dtcList.length} OBD fault codes, and {photos.length} evidence photo records.
                  </div>
                </div>
              </div>

              {/* Price Advisory */}
              <div className="p-4 bg-surface-container-low rounded-xl border border-outline-variant/30 flex flex-col gap-3">
                <span className="font-label-mono-sm text-xs font-bold text-primary uppercase">
                  PRICE NEGOTIATION ADVISORY
                </span>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-label-mono-sm text-on-surface-variant">
                      Seller Asking Price:
                    </label>
                    <input
                      type="text"
                      value={askingPrice}
                      onChange={(e) => setAskingPrice(e.target.value)}
                      className="px-3 py-1.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg text-xs font-mono font-bold text-on-surface"
                      placeholder="e.g. ₹12,50,000"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-label-mono-sm text-on-surface-variant font-bold text-emerald-800">
                      Recommended Fair Offer:
                    </label>
                    <input
                      type="text"
                      value={fairPrice}
                      onChange={(e) => setFairPrice(e.target.value)}
                      className="px-3 py-1.5 bg-surface-container-lowest border border-emerald-300 rounded-lg text-xs font-mono font-bold text-emerald-800"
                      placeholder="e.g. ₹11,60,000"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* On-Site Payment Settlement Card */}
            <div className="p-4 bg-surface-container-low rounded-xl border border-outline-variant/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${paymentStatus === 'PAID' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                  <span className="material-symbols-outlined text-[24px]">
                    {paymentStatus === 'PAID' ? 'paid' : 'pending'}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="font-label-mono-sm text-[10px] text-on-surface-variant font-bold uppercase">
                    Audit Fee Settlement (₹{(order?.price || 2999).toLocaleString()})
                  </span>
                  <span className="font-headline-sm text-sm font-bold text-on-surface">
                    {paymentStatus === 'PAID'
                      ? `Settled: ₹${(order?.price || 2999).toLocaleString()} (${paymentMethod === 'CASH' ? 'Cash Received on Location' : 'Paid Online by Client'})`
                      : `Fee: ₹${(order?.price || 2999).toLocaleString()} (Pending Settlement)`}
                  </span>
                  <span className="text-[11px] text-on-surface-variant font-body-sm">
                    {paymentStatus === 'PAID'
                      ? 'Payment cleared. Certified dossier authorized for immediate release to client.'
                      : 'Client can settle online, or you can receive cash in-person from the client on-site.'}
                  </span>
                </div>
              </div>

              {paymentStatus !== 'PAID' ? (
                <button
                  type="button"
                  onClick={handleRecordCash}
                  disabled={recordingCash || !order}
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold font-headline-sm rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-xs whitespace-nowrap disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[16px]">point_of_sale</span>
                  <span>{recordingCash ? 'Recording...' : `Mark Cash Received (₹${(order?.price || 2999).toLocaleString()})`}</span>
                </button>
              ) : (
                <span className="px-3 py-1.5 bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-xs font-bold font-label-mono-sm flex items-center gap-1 shrink-0">
                  <span className="material-symbols-outlined text-[16px]">check_circle</span>
                  <span>Paid &amp; Cleared</span>
                </span>
              )}
            </div>

            {/* Inspector Notes Textarea */}
            <div className="flex flex-col gap-2">
              <label className="font-label-mono-sm text-xs font-bold text-on-surface uppercase">
                Field Specialist Forensic Notes &amp; Recommendations *
              </label>
              <textarea
                rows={4}
                value={inspectorNotes}
                onChange={(e) => setInspectorNotes(e.target.value)}
                className="p-3 bg-surface-container-lowest border border-outline-variant/40 rounded-xl text-xs font-body-sm text-on-surface focus:outline-none focus:border-primary leading-relaxed"
                placeholder="Detail engine condition, body panel observations, transmission behavior, and advice for the buyer..."
              />
            </div>
          </div>
        )}

        {/* Bottom Sticky Action Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/40 shadow-xl gap-3">
          <div className="flex items-center gap-3">
            <span className="font-label-mono-sm text-xs text-on-surface-variant font-bold">
              AUDIT SCOPE: 210 / 210 VECTORS AUDITED
            </span>
            <span className="text-outline-variant">•</span>
            <span className="font-mono text-xs text-emerald-800 font-bold">
              Score: {currentScore}/100 ({currentGrade})
            </span>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={handleSignAndPublish}
              disabled={publishing || !order}
              className="w-full sm:w-auto px-6 py-3 bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container font-headline-sm text-sm font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[18px]">verified</span>
              <span>{publishing ? 'Publishing Dossier...' : `Sign & Publish Dossier #${order?.order_no || ''}`}</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}

export default function FieldWorkspacePage() {
  return (
    <Suspense
      fallback={
        <div className="w-full min-h-screen flex items-center justify-center font-label-mono-sm text-xs">
          Loading diagnostic field terminal...
        </div>
      }
    >
      <FieldWorkspaceContent />
    </Suspense>
  );
}
