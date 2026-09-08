import React from 'react';
import Link from 'next/link';

interface BrandLogoProps {
  /** Size preset */
  size?: 'sm' | 'md' | 'lg';
  /** Whether to show the subtitle (Vehicle Audit • Independent Verification) */
  showSubtitle?: boolean;
  /** Optional href link (defaults to '/') */
  href?: string;
  /** Extra wrapper classes */
  className?: string;
  /** For dark backgrounds */
  inverted?: boolean;
}

/**
 * CarShieldIcon
 * Bold car silhouette with forensic security shield & checkmark
 * Styled in the website's signature primary orange (#D04A02 / #EA580C)
 */
export function CarShieldIcon({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="carShieldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#EA580C" />
          <stop offset="100%" stop-color="#C2410C" />
        </linearGradient>
      </defs>

      {/* --- CAR EMBLEM --- */}
      {/* Wheels */}
      <rect x="10" y="74" width="18" height="15" rx="7.5" fill="url(#carShieldGrad)" />
      <rect x="70" y="74" width="18" height="15" rx="7.5" fill="url(#carShieldGrad)" />

      {/* Car Windshield / Roof / A-Pillar */}
      <path
        d="M 19 44 L 32 26 L 45 26 C 45 26, 46 32, 48 37 L 27 41 L 19 44 Z"
        fill="url(#carShieldGrad)"
      />
      <path
        d="M 17 44 L 29 27 C 30 25, 32 24, 34 24 L 44 24 C 47 24, 48 27, 47 30 L 45 36 C 44 38, 42 40, 39 40 L 22 43 C 19 44, 17 44, 17 44 Z"
        fill="url(#carShieldGrad)"
      />

      {/* Car Main Body & Bumper */}
      <path
        d="M 7 57 C 7 52, 11 48, 16 48 L 47 48 C 50 54, 55 58, 62 61 L 85 61 C 90 61, 93 64, 93 69 L 93 73 C 93 78, 89 82, 84 82 L 73 82 C 73 76, 68 71, 62 71 L 36 71 C 30 71, 25 76, 25 82 L 15 82 C 10 82, 7 78, 7 73 Z"
        fill="url(#carShieldGrad)"
      />

      {/* Headlights (rounded cutout pills) */}
      <rect x="13" y="60" width="16" height="7" rx="3.5" fill="#FFFFFF" />
      <rect x="62" y="60" width="16" height="7" rx="3.5" fill="#FFFFFF" />

      {/* --- SHIELD WITH CHECKMARK --- */}
      {/* Shield Silhouette */}
      <path
        d="M 53 11 C 66 4, 85 4, 97 11 C 97 38, 90 57, 75 67 C 60 57, 53 38, 53 11 Z"
        fill="url(#carShieldGrad)"
      />

      {/* Bold Checkmark inside Shield */}
      <path
        d="M 63 35 L 71 43 L 87 25"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * BrandLogo Component
 * Combines the bold car + shield icon with the exact brand typography
 * using pure HTML, SVG, and CSS.
 */
export default function BrandLogo({
  size = 'md',
  showSubtitle = true,
  href = '/',
  className = '',
  inverted = false,
}: BrandLogoProps) {
  const iconSizes = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
  };

  const titleSizes = {
    sm: 'text-xl',
    md: 'text-2xl sm:text-[28px]',
    lg: 'text-3xl sm:text-4xl',
  };

  const logoMarkup = (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      {/* Bold Car + Shield Icon */}
      <div className="shrink-0 flex items-center justify-center filter drop-shadow-sm">
        <CarShieldIcon className={iconSizes[size]} />
      </div>

      {/* Wordmark & Subtitle */}
      <div className="flex flex-col justify-center leading-none">
        {/* Main Wordmark */}
        <div className="flex items-center">
          <span
            className={`font-[900] tracking-[-1.2px] ${titleSizes[size]} ${
              inverted ? 'text-white' : 'text-[#0A0D14]'
            }`}
            style={{ fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}
          >
            Car
          </span>
          <span
            className={`font-[900] tracking-[-1.2px] ${titleSizes[size]} text-[#D04A02]`}
            style={{ fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}
          >
            Centric
          </span>

          {/* Precision Hex / Focal Dot Accent */}
          <svg
            className="w-2.5 h-2.5 text-[#D04A02] fill-current ml-1 -mt-2 shrink-0"
            viewBox="0 0 10 10"
            aria-hidden="true"
          >
            <polygon points="5,0 9.3,2.5 9.3,7.5 5,10 0.7,7.5 0.7,2.5" />
          </svg>
        </div>

        {/* Subtitle Badge & Independent Verification */}
        {showSubtitle && (
          <div className="flex items-center gap-1.5 mt-1.5">
            {/* Sub-tagline background pill / badge */}
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[3px] bg-[#F1F3F5] text-[9px] font-bold tracking-[1.1px] text-[#0F1115] border border-[#E2E5E9]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D04A02] shrink-0" />
              <span style={{ fontFamily: "'JetBrains Mono', SFMono-Regular, Menlo, Monaco, Consolas, monospace" }}>
                VEHICLE AUDIT
              </span>
            </span>

            {/* Divider dot */}
            <span className="text-[#94A3B8] text-[9px] font-bold">•</span>

            {/* Secondary Title / Tagline descriptor */}
            <span
              className="text-[10px] font-bold tracking-[1.8px] text-[#525866] uppercase whitespace-nowrap"
              style={{ fontFamily: "Inter, -apple-system, BlinkMacSystemFont, sans-serif" }}
            >
              INDEPENDENT VERIFICATION
            </span>
          </div>
        )}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="inline-flex items-center group transition-opacity hover:opacity-95">
        {logoMarkup}
      </Link>
    );
  }

  return logoMarkup;
}
