import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="flex flex-col w-full">
      {/* Top Technical Notification Bar */}
      <section className="w-full bg-surface-container-high py-space-xs px-gutter-desktop border-b border-outline-variant/20">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-space-sm font-label-mono-sm text-xs text-on-surface-variant">
          <div className="flex items-center gap-space-xs">
            <span className="inline-block w-2 h-2 rounded-full bg-primary animate-pulse"></span>
            <span className="font-bold text-on-surface tracking-wide">ACTIVE DISPATCH:</span>
            <span>48 Certified Diagnostic Engineers on field across BLR, DEL-NCR, BOM, HYD &amp; PNQ</span>
          </div>
          <div className="flex items-center gap-space-md">
            <span className="text-tertiary">CALIBRATION STANDARD: ISO/IEC 17020 COMPLIANT</span>
            <span className="hidden md:inline text-outline">•</span>
            <span className="hidden md:inline font-bold text-primary">ZERO BROKERAGE KICKBACK COVENANT</span>
          </div>
        </div>
      </section>

      {/* Hero Section */}
      <section className="relative w-full bg-surface py-space-2xl md:py-space-3xl px-gutter-desktop overflow-hidden border-b border-outline-variant/30">
        <div
          className="absolute inset-0 opacity-[0.03] pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(#191c1d 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        ></div>
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-space-xl items-center relative z-10">
          {/* Left Column: Editorial Manifesto & Conversion */}
          <div className="lg:col-span-6 flex flex-col gap-space-lg">
            <div className="flex flex-col gap-space-xs">
              <div className="inline-flex items-center gap-space-xs px-space-sm py-space-xxs bg-primary-fixed text-on-primary-fixed rounded-full w-fit font-label-mono-sm text-xs uppercase tracking-wider">
                <span className="material-symbols-outlined text-[15px]">shield</span>
                Independent Pre-Owned Car Inspection
              </div>
              <h1 className="font-headline-display text-4xl lg:text-5xl font-bold text-on-surface tracking-tight leading-tight mt-space-xs">
                Don&apos;t Buy a Used Car{' '}
                <span className="text-primary underline decoration-primary-fixed-dim underline-offset-8">
                  Blind.
                </span>
              </h1>
              <p className="font-headline-md text-xl text-tertiary font-medium mt-space-xxs">
                Know Your Car Before You Buy.
              </p>
            </div>
            
            <p className="font-body-lg text-base text-on-surface-variant max-w-xl leading-relaxed">
              Book a certified pre-owned car inspection online in 2 minutes. Our independent specialist travels directly to the seller&apos;s location—whether private owners, OLX, CarDekho, Spinny, or local dealers—to conduct a rigorous 210-point mechanical check before you wire any money. You receive an instant digital dossier with photos, fault codes, and a clear buy or skip verdict on your phone.
            </p>

            {/* 3 Quick Process Highlights for Instant Clarity */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="flex items-center gap-2 p-2.5 rounded-lg bg-surface-container-low border border-outline-variant/30">
                <span className="material-symbols-outlined text-primary text-[20px] shrink-0">touch_app</span>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-on-surface">1. Book Online</span>
                  <span className="text-[10px] text-on-surface-variant">Car model &amp; seller address</span>
                </div>
              </div>
              <div className="flex items-center gap-2 p-2.5 rounded-lg bg-surface-container-low border border-outline-variant/30">
                <span className="material-symbols-outlined text-primary text-[20px] shrink-0">engineering</span>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-on-surface">2. Doorstep Audit</span>
                  <span className="text-[10px] text-on-surface-variant">210+ points checked on-site</span>
                </div>
              </div>
              <div className="flex items-center gap-2 p-2.5 rounded-lg bg-surface-container-low border border-outline-variant/30">
                <span className="material-symbols-outlined text-primary text-[20px] shrink-0">verified</span>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-on-surface">3. Phone Report</span>
                  <span className="text-[10px] text-on-surface-variant">Delivered in 3 hours</span>
                </div>
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-space-sm pt-space-xs">
              <Link
                href="/book"
                className="px-space-lg py-space-md bg-primary-container text-on-primary-container font-headline-sm text-base font-semibold rounded-lg hover:bg-primary transition-all flex items-center justify-center gap-space-xs shadow-md shadow-primary/20"
              >
                <span className="material-symbols-outlined text-[20px]">assignment_turned_in</span>
                <span>Inspect a Car — From ₹1,499</span>
              </Link>
              <Link
                href="/sample-report"
                className="px-space-lg py-space-md bg-surface-container-lowest text-on-surface font-headline-sm text-base font-semibold rounded-lg shadow-sm border border-outline-variant/40 hover:bg-surface-container transition-all flex items-center justify-center gap-space-xs"
              >
                <span className="material-symbols-outlined text-primary text-[20px]">troubleshoot</span>
                <span>Explore Live Sample Report</span>
              </Link>
            </div>

            {/* Statutory Guarantee Badge */}
            <div className="flex items-center gap-space-sm p-space-sm bg-surface-container-low rounded-xl shadow-sm border border-outline-variant/30">
              <div className="w-10 h-10 rounded-lg bg-surface-container-lowest flex items-center justify-center flex-shrink-0 border border-outline-variant/20">
                <span className="material-symbols-outlined text-primary text-[22px]">verified_user</span>
              </div>
              <div className="flex flex-col">
                <span className="font-label-mono-md text-xs font-bold text-on-surface uppercase tracking-wider">
                  100% Buyer Independent • Zero Dealer Commissions
                </span>
                <span className="font-body-sm text-xs text-on-surface-variant">
                  We never list, broker, or finance vehicles. Our sole fiduciary duty is to protect you from lemons.
                </span>
              </div>
            </div>

            {/* Marketplace Integration Pill Matrix */}
            <div className="flex flex-col gap-space-xs pt-space-xs">
              <span className="font-label-mono-sm text-xs uppercase text-on-surface-variant tracking-wider">
                Works With Any Vehicle Listing Across:
              </span>
              <div className="flex flex-wrap items-center gap-space-xs font-label-mono-sm text-xs">
                {['OLX Cars', 'CarDekho', 'Cars24', 'Facebook Marketplace', 'Spinny Max', 'Independent City Dealerships'].map((platform) => (
                  <span
                    key={platform}
                    className="px-space-sm py-space-xxs bg-surface-container-high text-on-surface rounded-full border border-outline-variant/30"
                  >
                    {platform}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: High-Fidelity Forensic Automotive Verification Console Widget */}
          <div className="lg:col-span-6">
            <div className="bg-surface-container-lowest rounded-xl shadow-xl border border-outline-variant/40 p-space-md flex flex-col gap-space-md">
              {/* Console Top Bar */}
              <div className="flex items-center justify-between bg-surface-container px-space-md py-space-xs rounded-lg border border-outline-variant/20">
                <div className="flex items-center gap-space-xs">
                  <span className="w-2.5 h-2.5 rounded-full bg-primary animate-ping"></span>
                  <span className="font-label-mono-md text-xs font-bold text-on-surface">LIVE FIELD AUDIT #CC-84920</span>
                </div>
                <div className="flex items-center gap-space-xs font-label-mono-sm text-xs text-on-surface-variant">
                  <span>INDIRANAGAR, BLR</span>
                  <span className="px-2 py-0.5 bg-surface-container-lowest rounded text-primary font-bold">ACTIVE</span>
                </div>
              </div>

              {/* Vehicle Identity Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm bg-surface-container-low p-space-md rounded-lg border border-outline-variant/20">
                <div className="flex flex-col">
                  <span className="font-label-mono-sm text-xs uppercase text-primary font-bold">AUDITED TARGET</span>
                  <h2 className="font-headline-sm text-lg font-bold text-on-surface">2021 Hyundai Creta 1.4 SX(O) Turbo DCT</h2>
                  <span className="font-label-mono-sm text-xs text-on-surface-variant">VIN: MALC381CLMB049182 • 42,190 km</span>
                </div>
                <div className="flex flex-col items-end bg-surface-container-lowest p-2 rounded-lg border border-outline-variant/30">
                  <span className="font-label-mono-sm text-[10px] uppercase text-on-surface-variant">HEALTH SCORE</span>
                  <span className="font-label-mono-lg text-2xl font-bold text-emerald-700">88/100</span>
                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full">GRADE A-</span>
                </div>
              </div>

              {/* Telemetry Breakdown Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="p-3 bg-surface-container-low rounded-lg flex flex-col border border-outline-variant/20">
                  <span className="text-[10px] font-label-mono-sm uppercase text-on-surface-variant">Paint Gauge</span>
                  <span className="text-sm font-label-mono-md font-bold text-emerald-700">110-135 µm</span>
                  <span className="text-[10px] text-emerald-600">Factory Original</span>
                </div>
                <div className="p-3 bg-surface-container-low rounded-lg flex flex-col border border-outline-variant/20">
                  <span className="text-[10px] font-label-mono-sm uppercase text-on-surface-variant">OBD Scans</span>
                  <span className="text-sm font-label-mono-md font-bold text-emerald-700">0 DTC Codes</span>
                  <span className="text-[10px] text-emerald-600">ECU Clear</span>
                </div>
                <div className="p-3 bg-surface-container-low rounded-lg flex flex-col border border-outline-variant/20">
                  <span className="text-[10px] font-label-mono-sm uppercase text-on-surface-variant">Chassis Integrity</span>
                  <span className="text-sm font-label-mono-md font-bold text-amber-700">Rear Bumper Repaired</span>
                  <span className="text-[10px] text-amber-600">Minor Cosmetic</span>
                </div>
                <div className="p-3 bg-surface-container-low rounded-lg flex flex-col border border-outline-variant/20">
                  <span className="text-[10px] font-label-mono-sm uppercase text-on-surface-variant">RTO Clearance</span>
                  <span className="text-sm font-label-mono-md font-bold text-emerald-700">VERIFIED</span>
                  <span className="text-[10px] text-emerald-600">Zero Hypothecation</span>
                </div>
              </div>

              <Link
                href="/sample-report"
                className="w-full text-center py-2.5 bg-primary-container text-on-primary-container font-headline-sm text-sm font-bold rounded-lg hover:bg-primary transition-colors flex items-center justify-center gap-2"
              >
                <span>View Complete Live Dossier</span>
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works - Simplified Language for Every Car Buyer */}
      <section id="how-it-works" className="w-full py-space-3xl px-gutter-desktop bg-surface border-b border-outline-variant/30">
        <div className="max-w-7xl mx-auto flex flex-col gap-space-2xl">
          {/* Section Heading */}
          <div className="flex flex-col gap-space-xs text-center max-w-2xl mx-auto">
            <span className="font-label-mono-sm text-xs font-bold text-primary uppercase tracking-widest">
              SIMPLE 3-STEP PROCESS
            </span>
            <h2 className="font-headline-lg text-3xl md:text-4xl font-bold text-on-surface">
              How CarCentric Works
            </h2>
            <p className="font-body-md text-on-surface-variant text-base">
              You pick the car. We inspect it on-site with forensic diagnostic equipment before you wire any money to the seller.
            </p>
          </div>

          {/* 3 Step Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-space-lg relative">
            {/* Step 1 */}
            <div className="bg-surface-container-lowest p-space-xl rounded-2xl border border-outline-variant/40 shadow-sm flex flex-col gap-space-md relative hover:shadow-md hover:border-primary/40 transition-all">
              <div className="flex items-center justify-between">
                <div className="w-14 h-14 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[30px]">touch_app</span>
                </div>
                <span className="font-label-mono-lg text-2xl font-bold text-outline-variant">
                  01
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="font-label-mono-sm text-xs font-bold text-primary uppercase tracking-wider">
                  STEP 1 • 2 MINUTES
                </span>
                <h3 className="font-headline-sm text-xl font-bold text-on-surface">
                  Book Online &amp; Share Location
                </h3>
                <p className="font-body-sm text-sm text-on-surface-variant leading-relaxed">
                  Enter the vehicle model and the seller&apos;s city and contact details. We inspect cars anywhere—private driveways, local dealerships, Spinny hubs, or OLX sellers.
                </p>
              </div>
            </div>

            {/* Step 2 */}
            <div className="bg-surface-container-lowest p-space-xl rounded-2xl border border-outline-variant/40 shadow-sm flex flex-col gap-space-md relative hover:shadow-md hover:border-primary/40 transition-all">
              <div className="flex items-center justify-between">
                <div className="w-14 h-14 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[30px]">engineering</span>
                </div>
                <span className="font-label-mono-lg text-2xl font-bold text-outline-variant">
                  02
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="font-label-mono-sm text-xs font-bold text-primary uppercase tracking-wider">
                  STEP 2 • ON-SITE AUDIT
                </span>
                <h3 className="font-headline-sm text-xl font-bold text-on-surface">
                  Specialist Inspects the Vehicle
                </h3>
                <p className="font-body-sm text-sm text-on-surface-variant leading-relaxed">
                  Our certified diagnostic engineer travels directly to the car. Equipped with paint depth gauges, OBD scanners, and mechanical testers, they check over 210 points.
                </p>
              </div>
            </div>

            {/* Step 3 */}
            <div className="bg-surface-container-lowest p-space-xl rounded-2xl border border-outline-variant/40 shadow-sm flex flex-col gap-space-md relative hover:shadow-md hover:border-primary/40 transition-all">
              <div className="flex items-center justify-between">
                <div className="w-14 h-14 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[30px]">verified</span>
                </div>
                <span className="font-label-mono-lg text-2xl font-bold text-outline-variant">
                  03
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="font-label-mono-sm text-xs font-bold text-primary uppercase tracking-wider">
                  STEP 3 • DELIVERED IN 3 HOURS
                </span>
                <h3 className="font-headline-sm text-xl font-bold text-on-surface">
                  Get Your Digital Dossier &amp; Verdict
                </h3>
                <p className="font-body-sm text-sm text-on-surface-variant leading-relaxed">
                  Receive a clear digital report on your phone complete with accidental damage history, repaint scans, computer fault codes, photos, and a clear buy or skip verdict.
                </p>
              </div>
            </div>
          </div>

          {/* Quick Call to Action Banner inside How It Works */}
          <div className="bg-surface-container-low rounded-2xl border border-outline-variant/30 p-space-lg flex flex-col sm:flex-row items-center justify-between gap-space-md text-center sm:text-left">
            <div className="flex flex-col">
              <span className="font-headline-sm text-base font-bold text-on-surface">
                Ready to verify a used car before buying?
              </span>
              <span className="font-body-sm text-xs text-on-surface-variant">
                Same-day specialist dispatch available across Bengaluru, Delhi-NCR, Mumbai, Pune, Hyderabad, and Kochi.
              </span>
            </div>
            <div className="flex items-center gap-space-sm flex-shrink-0">
              <Link
                href="/book"
                className="px-space-lg py-2.5 bg-primary text-white font-headline-sm text-sm font-bold rounded-lg hover:bg-primary-container transition-colors shadow-sm"
              >
                Book Inspection Now
              </Link>
              <Link
                href="/sample-report"
                className="px-space-md py-2.5 bg-surface-container-lowest text-on-surface font-headline-sm text-sm font-semibold rounded-lg border border-outline-variant/40 hover:bg-surface-container transition-colors"
              >
                Sample Report
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 210-Point Inspection Pillars Section */}
      <section className="w-full py-space-3xl px-gutter-desktop bg-surface-container-low border-b border-outline-variant/30">
        <div className="max-w-7xl mx-auto flex flex-col gap-space-xl">
          <div className="flex flex-col gap-space-xs text-center max-w-2xl mx-auto">
            <span className="font-label-mono-sm text-xs font-bold text-primary uppercase tracking-widest">
              UNCOMPROMISED MECHANICAL AUDIT
            </span>
            <h2 className="font-headline-lg text-3xl font-bold text-on-surface">
              210 Scientific Verification Vectors
            </h2>
            <p className="font-body-md text-on-surface-variant text-sm">
              Every appraisal is conducted by a qualified automotive diagnostic engineer equipped with paint thickness micrometers, OBD-II scanners, hydraulic jacks, and digital compression testers.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-space-md">
            {[
              {
                icon: 'view_in_ar',
                title: 'Chassis & Frame Geometry',
                desc: 'Ultrasonic paint depth gauge scan across 48 panel points to detect body filler, re-painted panels, hidden structural rust, and apron weld alignments.',
                count: '48 Checkpoints',
              },
              {
                icon: 'memory',
                title: 'OBD-II & ECU Diagnostic',
                desc: 'Deep electronic scan for hidden Diagnostic Trouble Codes (DTCs), odometer tampering, airbag module reset history, and transmission sensor faults.',
                count: '54 Checkpoints',
              },
              {
                icon: 'engineering',
                title: 'Engine & Mechanical Health',
                desc: 'Cold-start blowby verification, fluid contamination analysis, turbocharger spool telemetry, timing belt wear, and engine mount dampening test.',
                count: '62 Checkpoints',
              },
              {
                icon: 'gavel',
                title: 'RTO Title & History Audit',
                desc: 'Verification against official VAHAN & NCRB databases for bank hypothecation, active traffic challans, accident insurance claim history, and stolen status.',
                count: '46 Checkpoints',
              },
            ].map((pillar, i) => (
              <div
                key={i}
                className="bg-surface-container-lowest p-space-lg rounded-xl border border-outline-variant/30 shadow-sm flex flex-col gap-space-sm hover:border-primary/50 transition-colors"
              >
                <div className="w-12 h-12 rounded-lg bg-primary-fixed text-on-primary-fixed flex items-center justify-center">
                  <span className="material-symbols-outlined text-[26px]">{pillar.icon}</span>
                </div>
                <span className="font-label-mono-sm text-xs text-primary font-bold uppercase tracking-wider">
                  {pillar.count}
                </span>
                <h3 className="font-headline-sm text-lg font-bold text-on-surface">{pillar.title}</h3>
                <p className="font-body-sm text-xs text-on-surface-variant leading-relaxed">{pillar.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Transparent Pricing Section */}
      <section id="fee-calculator" className="w-full py-space-3xl px-gutter-desktop bg-surface border-b border-outline-variant/30">
        <div className="max-w-7xl mx-auto flex flex-col gap-space-xl">
          <div className="flex flex-col gap-space-xs text-center max-w-2xl mx-auto">
            <span className="font-label-mono-sm text-xs font-bold text-primary uppercase tracking-widest">
              STANDARDIZED FLAT PRICING
            </span>
            <h2 className="font-headline-lg text-3xl font-bold text-on-surface">
              No Hidden Fees. Zero Dealer Commissions.
            </h2>
            <p className="font-body-md text-on-surface-variant text-sm">
              Pay flat inspection fees directly. We deliver a un-biased, 30+ page PDF dossier + video walkthrough within 3 hours.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-space-lg">
            {/* Standard Tier */}
            <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 p-space-lg flex flex-col justify-between gap-space-md shadow-sm">
              <div className="flex flex-col gap-space-xs">
                <span className="font-label-mono-sm text-xs text-on-surface-variant uppercase font-bold">HATCHBACK &amp; SEDAN</span>
                <h3 className="font-headline-md text-2xl font-bold text-on-surface">Standard Inspection</h3>
                <div className="flex items-baseline gap-1 py-2">
                  <span className="text-3xl font-bold font-label-mono-lg text-on-surface">₹1,499</span>
                  <span className="text-xs text-on-surface-variant">/ vehicle audit</span>
                </div>
                <ul className="flex flex-col gap-2 font-body-sm text-xs text-on-surface-variant pt-2">
                  <li className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-emerald-600 text-base">check_circle</span>
                    Full 210-Point Mechanical Checklist
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-emerald-600 text-base">check_circle</span>
                    Paint Depth Micrometer Scan
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-emerald-600 text-base">check_circle</span>
                    Standard OBD Diagnostic ECU Scan
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-emerald-600 text-base">check_circle</span>
                    Vahan RTO Title &amp; Challan Check
                  </li>
                </ul>
              </div>
              <Link
                href="/book?tier=standard"
                className="w-full text-center py-2.5 bg-surface-container-high text-on-surface font-bold text-sm rounded-lg hover:bg-surface-container-highest transition-colors"
              >
                Select Standard
              </Link>
            </div>

            {/* Pro Tier (Featured) */}
            <div className="bg-surface-container-lowest rounded-xl border-2 border-primary p-space-lg flex flex-col justify-between gap-space-md shadow-lg relative">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-on-primary font-label-mono-sm text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full">
                MOST POPULAR FOR SUVS &amp; TURBOS
              </div>
              <div className="flex flex-col gap-space-xs pt-2">
                <span className="font-label-mono-sm text-xs text-primary uppercase font-bold">COMPREHENSIVE DIAGNOSTIC</span>
                <h3 className="font-headline-md text-2xl font-bold text-on-surface">Diagnostic Pro Audit</h3>
                <div className="flex items-baseline gap-1 py-2">
                  <span className="text-4xl font-bold font-label-mono-lg text-primary">₹2,999</span>
                  <span className="text-xs text-on-surface-variant">/ vehicle audit</span>
                </div>
                <ul className="flex flex-col gap-2 font-body-sm text-xs text-on-surface-variant pt-2">
                  <li className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-emerald-600 text-base">check_circle</span>
                    Everything in Standard Tier
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-emerald-600 text-base">check_circle</span>
                    Deep ECU Flash History &amp; Tamper Check
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-emerald-600 text-base">check_circle</span>
                    Underbody Hydraulic Lift / Ramp Inspection
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-emerald-600 text-base">check_circle</span>
                    Inspector 15-min Live Video Call Report Walkthrough
                  </li>
                </ul>
              </div>
              <Link
                href="/book?tier=pro"
                className="w-full text-center py-2.5 bg-primary-container text-on-primary-container font-bold text-sm rounded-lg hover:bg-primary transition-colors shadow-md shadow-primary/20"
              >
                Book Diagnostic Pro
              </Link>
            </div>

            {/* Supercar / Luxury Tier */}
            <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 p-space-lg flex flex-col justify-between gap-space-md shadow-sm">
              <div className="flex flex-col gap-space-xs">
                <span className="font-label-mono-sm text-xs text-on-surface-variant uppercase font-bold">GERMAN &amp; LUXURY IMPORTS</span>
                <h3 className="font-headline-md text-2xl font-bold text-on-surface">Luxury &amp; Import Audit</h3>
                <div className="flex items-baseline gap-1 py-2">
                  <span className="text-3xl font-bold font-label-mono-lg text-on-surface">₹5,999</span>
                  <span className="text-xs text-on-surface-variant">/ vehicle audit</span>
                </div>
                <ul className="flex flex-col gap-2 font-body-sm text-xs text-on-surface-variant pt-2">
                  <li className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-emerald-600 text-base">check_circle</span>
                    BMW / Mercedes / Audi / Porsche Specialized Scan
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-emerald-600 text-base">check_circle</span>
                    Air Suspension &amp; Transmission Telemetry
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-emerald-600 text-base">check_circle</span>
                    Master Technician (10+ yrs exp) Lead Audit
                  </li>
                </ul>
              </div>
              <Link
                href="/book?tier=luxury"
                className="w-full text-center py-2.5 bg-surface-container-high text-on-surface font-bold text-sm rounded-lg hover:bg-surface-container-highest transition-colors"
              >
                Select Luxury Audit
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Role Navigation Quick Banner */}
      <section className="w-full bg-surface-container py-space-xl px-gutter-desktop border-b border-outline-variant/30">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-space-lg bg-surface-container-lowest p-space-lg rounded-xl border border-outline-variant/40 shadow-sm">
          <div className="flex flex-col gap-1">
            <span className="font-label-mono-sm text-xs text-primary font-bold uppercase tracking-wider">
              PORTAL ACCESS &amp; FIELD OPERATIONS
            </span>
            <h3 className="font-headline-sm text-xl font-bold text-on-surface">Are you a Diagnostic Engineer or Dealership?</h3>
            <p className="font-body-sm text-xs text-on-surface-variant">
              Log in to access your active dispatch workspace, upload inspection checklists, or manage corporate fleet audits.
            </p>
          </div>
          <div className="flex items-center gap-space-sm flex-shrink-0">
            <Link
              href="/inspector-portal"
              className="px-space-md py-space-xs bg-surface-container-high text-on-surface font-bold text-xs rounded-lg hover:bg-surface-container-highest transition-colors"
            >
              Inspector Portal
            </Link>
            <Link
              href="/onboarding"
              className="px-space-md py-space-xs bg-primary text-on-primary font-bold text-xs rounded-lg hover:bg-primary-container transition-colors"
            >
              Apply as Inspector
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
