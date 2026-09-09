'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';

export default function SampleReportPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'paint' | 'obd' | 'chassis' | 'photos'>('overview');

  const vehicleName = '2021 Hyundai Creta 1.4 SX(O) Turbo DCT';
  const orderNo = 'CC-DEMO-84920';
  const regNo = 'KA 03 MW 8492';
  const location = 'Indiranagar, Bengaluru';
  const status = 'COMPLETED';
  const tier = 'DIAGNOSTIC PRO';
  const price = 2999;
  const healthScore = 88;

  return (
    <div className="w-full min-h-screen bg-surface py-space-xl px-gutter-desktop">
      <div className="max-w-7xl mx-auto flex flex-col gap-space-lg">

        {/* First-Time User Experience Banner */}
        <div className="bg-primary/5 border border-primary/20 rounded-2xl p-space-md flex flex-col md:flex-row items-start md:items-center justify-between gap-space-md">
          <div className="flex items-center gap-space-sm">
            <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center flex-shrink-0">
              <span className="material-symbols-outlined text-[24px]">visibility</span>
            </div>
            <div className="flex flex-col">
              <span className="font-label-mono-sm text-[10px] uppercase font-bold text-primary tracking-widest">
                PROSPECTIVE BUYER DEMONSTRATION
              </span>
              <strong className="font-headline-sm text-sm text-on-surface">
                Forensic Vehicle Audit Dossier (Reference Sample)
              </strong>
              <span className="font-body-sm text-xs text-on-surface-variant">
                Experience the depth of our 210-point mechanical, paint micrometer, and OBD telemetry audit before creating an account.
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!user ? (
              <>
                <Link
                  href="/signup"
                  className="px-4 py-2 bg-surface-container text-on-surface font-headline-sm text-xs font-bold rounded-lg hover:bg-surface-container-high transition-colors whitespace-nowrap"
                >
                  Create Account
                </Link>
                <Link
                  href="/book"
                  className="px-4 py-2 bg-primary-container text-on-primary-container font-headline-sm text-xs font-bold rounded-lg hover:bg-primary transition-colors whitespace-nowrap shadow-sm flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">assignment_turned_in</span>
                  <span>Book Inspection</span>
                </Link>
              </>
            ) : (
              <Link
                href={user?.role === 'admin' ? '/admin' : user?.role === 'inspector' ? '/inspector-portal' : '/dashboard'}
                className="px-4 py-2 bg-primary-container text-on-primary-container font-headline-sm text-xs font-bold rounded-lg hover:bg-primary transition-colors whitespace-nowrap shadow-sm flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">
                  {user?.role === 'admin' ? 'admin_panel_settings' : user?.role === 'inspector' ? 'engineering' : 'dashboard'}
                </span>
                <span>
                  {user?.role === 'admin' ? 'Operations Center' : user?.role === 'inspector' ? 'Inspector Terminal' : 'Go to My Dashboard'}
                </span>
              </Link>
            )}
          </div>
        </div>

        {/* Main Report Banner & Cert Bar */}
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-space-lg shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-space-md">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 font-label-mono-sm text-xs font-bold rounded-full bg-emerald-100 text-emerald-800">
                VERIFIED FORENSIC AUDIT
              </span>
              <span className="font-label-mono-sm text-xs text-on-surface-variant font-mono">
                DOSSIER #{orderNo}
              </span>
              <span className="px-2 py-0.5 rounded bg-surface-container text-on-surface-variant text-[10px] font-label-mono-sm font-bold">
                SAMPLE PREVIEW
              </span>
            </div>
            <h1 className="font-headline-lg text-2xl md:text-3xl font-bold text-on-surface">
              {vehicleName}
            </h1>
            <span className="font-label-mono-sm text-xs text-on-surface-variant">
              Reg: {regNo} • Location: {location}
            </span>
          </div>

          <div className="flex items-center gap-space-md bg-surface-container-low p-space-md rounded-xl border border-outline-variant/30">
            <div className="flex flex-col items-end">
              <span className="font-label-mono-sm text-[10px] uppercase text-on-surface-variant font-bold">
                MECHANICAL HEALTH SCORE
              </span>
              <div className="flex items-baseline gap-1">
                <span className="font-label-mono-lg text-4xl font-bold text-emerald-700">{healthScore}</span>
                <span className="text-sm font-bold text-on-surface-variant">/100</span>
              </div>
              <span className="font-label-mono-sm text-xs font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                GRADE A- (LOW RISK)
              </span>
            </div>
            <div className="w-12 h-12 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-bold text-xl shadow-sm">
              CC
            </div>
          </div>
        </div>

        {/* Audit Navigation Tabs */}
        <div className="flex items-center gap-space-xs overflow-x-auto border-b border-outline-variant/30 pb-space-xs font-label-mono-sm text-xs">
          {[
            { id: 'overview', label: 'Executive Summary & Diagnostics' },
            { id: 'paint', label: 'Paint Depth Micrometer (µm)' },
            { id: 'obd', label: 'OBD-II Diagnostic Scans' },
            { id: 'chassis', label: 'Chassis & Alignment Checks' },
            { id: 'photos', label: 'Forensic Photo Evidence' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-space-md py-space-xs rounded-lg font-bold transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-primary-container text-on-primary-container shadow-sm'
                  : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Overview */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
            {/* Left 8 Cols: Risk Matrix & Specs */}
            <div className="lg:col-span-8 flex flex-col gap-space-lg">
              {/* Risk Categorization Matrix */}
              <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 p-space-md flex flex-col gap-space-md shadow-sm">
                <h3 className="font-headline-sm text-lg font-bold text-on-surface border-b border-outline-variant/20 pb-2">
                  Categorized Risk Matrix (210 Checkpoints)
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-space-sm">
                  {/* Pass Card */}
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex flex-col gap-1">
                    <div className="flex items-center gap-1.5 text-emerald-800 font-label-mono-sm text-xs font-bold">
                      <span className="material-symbols-outlined text-[16px]">check_circle</span>
                      194 PASSED (92%)
                    </div>
                    <span className="font-body-sm text-xs text-emerald-900">
                      Engine compression normal, ECU clear, gearbox smooth, zero chassis structural deformities.
                    </span>
                  </div>

                  {/* Caution Card */}
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex flex-col gap-1">
                    <div className="flex items-center gap-1.5 text-amber-800 font-label-mono-sm text-xs font-bold">
                      <span className="material-symbols-outlined text-[16px]">warning</span>
                      14 ATTENTION (7%)
                    </div>
                    <span className="font-body-sm text-xs text-amber-900">
                      Minor wear on front brake pads (~30% life left), minor repainted rear bumper panel.
                    </span>
                  </div>

                  {/* Critical Card */}
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex flex-col gap-1">
                    <div className="flex items-center gap-1.5 text-rose-800 font-label-mono-sm text-xs font-bold">
                      <span className="material-symbols-outlined text-[16px]">dangerous</span>
                      2 FLAGS (1%)
                    </div>
                    <span className="font-body-sm text-xs text-rose-900">
                      Battery health at 64% cold cranking capacity. Replacement recommended within 3,000 km.
                    </span>
                  </div>
                </div>
              </div>

              {/* Target Vehicle Summary */}
              <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 p-space-md flex flex-col gap-space-sm shadow-sm">
                <h3 className="font-headline-sm text-lg font-bold text-on-surface border-b border-outline-variant/20 pb-2">
                  Target Vehicle Specifications &amp; Audit Scope
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs font-body-sm">
                  <div className="flex flex-col">
                    <span className="font-label-mono-sm text-[10px] text-on-surface-variant uppercase">Vehicle Name</span>
                    <strong className="text-on-surface font-bold">{vehicleName}</strong>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label-mono-sm text-[10px] text-on-surface-variant uppercase">Registration No</span>
                    <strong className="text-on-surface font-mono font-bold">{regNo}</strong>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label-mono-sm text-[10px] text-on-surface-variant uppercase">Operating City</span>
                    <strong className="text-on-surface font-bold">Bengaluru</strong>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label-mono-sm text-[10px] text-on-surface-variant uppercase">Inspection Package</span>
                    <strong className="text-primary font-bold">{tier} (₹{price})</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Right 4 Cols: Pricing Negotiation Advisory */}
            <div className="lg:col-span-4 flex flex-col gap-space-md">
              <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 p-space-md flex flex-col gap-space-sm shadow-sm">
                <span className="font-label-mono-sm text-xs font-bold text-primary uppercase">
                  FINANCIAL VALUATION ADVISORY
                </span>
                <div className="flex flex-col gap-1 border-b border-outline-variant/20 pb-space-sm">
                  <span className="text-xs text-on-surface-variant">Recommended Fair Purchase Offer:</span>
                  <span className="font-label-mono-lg text-2xl font-bold text-emerald-700">
                    ₹11,60,000
                  </span>
                  <span className="text-[11px] text-on-surface-variant">
                    Seller Asking: ₹12,50,000
                  </span>
                </div>
                <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200 flex flex-col gap-1 text-xs">
                  <strong className="text-emerald-900 font-bold">Negotiation Leverage:</strong>
                  <span className="text-emerald-800">
                    Cite battery replacement (₹6,500) and rear bumper repainting to negotiate up to ₹90,000 off asking price.
                  </span>
                </div>
              </div>

              {/* Sample CTA Card */}
              <div className="bg-primary/5 rounded-xl border border-primary/20 p-space-md flex flex-col gap-3">
                <h4 className="font-headline-sm text-sm font-bold text-on-surface">
                  Want this forensic audit for your car?
                </h4>
                <p className="font-body-sm text-xs text-on-surface-variant leading-relaxed">
                  Book an on-site inspection anywhere across Bengaluru, Delhi NCR, Mumbai, Pune, Hyderabad, or Kochi. We dispatch a certified technician within hours.
                </p>
                <Link
                  href="/book"
                  className="w-full py-2.5 bg-primary text-on-primary font-headline-sm text-xs font-bold rounded-lg text-center hover:bg-primary-container hover:text-on-primary-container transition-colors shadow-sm"
                >
                  Book Vehicle Inspection →
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Paint */}
        {activeTab === 'paint' && (
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 p-space-lg flex flex-col gap-space-md shadow-sm">
            <div className="flex flex-col gap-1">
              <h3 className="font-headline-sm text-lg font-bold text-on-surface">
                Ultrasonic Paint Thickness Scan for {vehicleName}
              </h3>
              <p className="font-body-sm text-xs text-on-surface-variant">
                Factory OEM paint thickness ranges between 90 µm – 130 µm. Repainted panels show &gt;160 µm; body filler reads &gt;250 µm.
              </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-space-sm font-label-mono-sm text-xs">
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                <span className="text-on-surface-variant block text-[10px]">Bonnet / Hood</span>
                <strong className="text-emerald-800 text-sm font-bold">108 µm (OEM)</strong>
              </div>
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                <span className="text-on-surface-variant block text-[10px]">Front Left Fender</span>
                <strong className="text-emerald-800 text-sm font-bold">115 µm (OEM)</strong>
              </div>
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <span className="text-on-surface-variant block text-[10px]">Rear Bumper Panel</span>
                <strong className="text-amber-800 text-sm font-bold">190 µm (Repainted)</strong>
              </div>
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                <span className="text-on-surface-variant block text-[10px]">Roof Panel</span>
                <strong className="text-emerald-800 text-sm font-bold">102 µm (OEM)</strong>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: OBD */}
        {activeTab === 'obd' && (
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 p-space-lg flex flex-col gap-space-md shadow-sm">
            <h3 className="font-headline-sm text-lg font-bold text-on-surface">
              OBD-II ECU Diagnostic Scan Log
            </h3>
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-3">
              <span className="material-symbols-outlined text-emerald-700 text-[28px]">verified</span>
              <div>
                <strong className="font-headline-sm text-sm text-emerald-900 font-bold block">
                  0 ACTIVE / STORED DIAGNOSTIC TROUBLE CODES (DTCs)
                </strong>
                <span className="font-body-sm text-xs text-emerald-800">
                  All ECU modules for {vehicleName} (Engine, Transmission, Airbag SRS, ABS/ESP, Electric Power Steering) responded with zero fault logs.
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4 & 5 Placeholders */}
        {(activeTab === 'chassis' || activeTab === 'photos') && (
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 p-space-lg flex flex-col gap-space-md shadow-sm">
            <h3 className="font-headline-sm text-lg font-bold text-on-surface">
              {activeTab === 'chassis' ? 'Chassis & Frame Geometry Audit' : 'High-Resolution Evidence Gallery'}
            </h3>
            <p className="font-body-sm text-xs text-on-surface-variant">
              24 high-resolution forensic photographic logs with damage loupe crosshairs attached to dossier #{orderNo} for {vehicleName}.
            </p>
          </div>
        )}

      </div>
    </div>
  );
}
