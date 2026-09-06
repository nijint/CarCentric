import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="w-full bg-surface-container-high text-on-surface-variant border-t border-outline-variant/30 py-space-2xl px-gutter-desktop mt-auto">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-space-xl">
        {/* Col 1 */}
        <div className="flex flex-col gap-space-sm md:col-span-1">
          <div className="flex items-center gap-space-xs">
            <div className="w-8 h-8 rounded bg-primary-container text-on-primary-container font-bold flex items-center justify-center text-sm">
              CC
            </div>
            <span className="font-headline-sm text-lg text-on-surface font-bold">CarCentric</span>
          </div>
          <p className="font-body-sm text-sm text-on-surface-variant">
            India&apos;s independent forensic vehicle verification &amp; mechanical audit platform. 210+ verification vectors for complete peace of mind.
          </p>
          <div className="font-label-mono-sm text-xs text-primary font-bold">
            ISO/IEC 17020 COMPLIANT DIAGNOSTICS
          </div>
        </div>

        {/* Col 2 */}
        <div className="flex flex-col gap-space-xs">
          <h4 className="font-headline-sm text-sm uppercase text-on-surface font-semibold tracking-wider">
            Platform Portals
          </h4>
          <Link href="/book" className="font-body-sm text-sm hover:text-primary transition-colors">
            Book Inspection Flow
          </Link>
          <Link href="/sample-report" className="font-body-sm text-sm hover:text-primary transition-colors">
            Sample Audit Dossier
          </Link>
          <Link href="/dashboard" className="font-body-sm text-sm hover:text-primary transition-colors">
            Client Buyer Portal
          </Link>
          <Link href="/inspector-portal" className="font-body-sm text-sm hover:text-primary transition-colors">
            Inspector Dispatch Hub
          </Link>
          <Link href="/field-workspace" className="font-body-sm text-sm hover:text-primary transition-colors">
            Field Technician Console
          </Link>
          <Link href="/onboarding" className="font-body-sm text-sm hover:text-primary transition-colors">
            Join as Certified Inspector
          </Link>
        </div>

        {/* Col 3 */}
        <div className="flex flex-col gap-space-xs">
          <h4 className="font-headline-sm text-sm uppercase text-on-surface font-semibold tracking-wider">
            Coverage Cities
          </h4>
          <span className="font-body-sm text-sm">Bengaluru (Indiranagar, HSR, Whitefield)</span>
          <span className="font-body-sm text-sm">Delhi NCR (Gurugram, Noida, Dwarka)</span>
          <span className="font-body-sm text-sm">Mumbai &amp; Thane</span>
          <span className="font-body-sm text-sm">Pune &amp; PCMC</span>
          <span className="font-body-sm text-sm">Hyderabad &amp; Secunderabad</span>
          <span className="font-body-sm text-sm">Kochi &amp; Ernakulam</span>
        </div>

        {/* Col 4 */}
        <div className="flex flex-col gap-space-xs">
          <h4 className="font-headline-sm text-sm uppercase text-on-surface font-semibold tracking-wider">
            Fiduciary Covenant
          </h4>
          <p className="font-body-sm text-xs leading-relaxed text-on-surface-variant">
            Zero brokerage kickback policy. CarCentric never buys, sells, or brokers financing for vehicles. Our inspectors represent buyer interests exclusively with photographic evidence.
          </p>
          <div className="pt-2 text-xs font-label-mono-sm text-outline">
            © 2026 CarCentric Verification Technologies Pvt Ltd. All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  );
}
