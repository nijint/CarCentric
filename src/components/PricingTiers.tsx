'use client';

import { useState } from 'react';
import Link from 'next/link';

interface Tier {
  id: 'standard' | 'pro' | 'luxury';
  subtitle: string;
  title: string;
  price: string;
  badge?: string;
  features: string[];
  ctaText: string;
  ctaHref: string;
}

const TIERS: Tier[] = [
  {
    id: 'standard',
    subtitle: 'HATCHBACK & SEDAN',
    title: 'Standard Inspection',
    price: '₹1,499',
    features: [
      'Full 210-Point Mechanical Checklist',
      'Paint Depth Micrometer Scan',
      'Standard OBD Diagnostic ECU Scan',
      'Vahan RTO Title & Challan Check',
    ],
    ctaText: 'Select Standard',
    ctaHref: '/book?tier=standard',
  },
  {
    id: 'pro',
    subtitle: 'COMPREHENSIVE DIAGNOSTIC',
    title: 'Diagnostic Pro Audit',
    price: '₹2,999',
    badge: 'MOST POPULAR FOR SUVS & TURBOS',
    features: [
      'Everything in Standard Tier',
      'Deep ECU Flash History & Tamper Check',
      'Underbody Hydraulic Lift / Ramp Inspection',
      'Inspector 15-min Live Video Call Report Walkthrough',
    ],
    ctaText: 'Book Diagnostic Pro',
    ctaHref: '/book?tier=pro',
  },
  {
    id: 'luxury',
    subtitle: 'GERMAN & LUXURY IMPORTS',
    title: 'Luxury & Import Audit',
    price: '₹5,999',
    features: [
      'BMW / Mercedes / Audi / Porsche Specialized Scan',
      'Air Suspension & Transmission Telemetry',
      'Master Technician (10+ yrs exp) Lead Audit',
      'Advanced High-Voltage Hybrid / EV Battery Test',
    ],
    ctaText: 'Select Luxury Audit',
    ctaHref: '/book?tier=luxury',
  },
];

export default function PricingTiers() {
  const [hoveredTier, setHoveredTier] = useState<'standard' | 'pro' | 'luxury'>('pro');

  return (
    <div
      className="grid grid-cols-1 md:grid-cols-3 gap-space-lg items-stretch"
      onMouseLeave={() => setHoveredTier('pro')}
    >
      {TIERS.map((tier) => {
        const isHovered = hoveredTier === tier.id;
        const isMiddle = tier.id === 'pro';

        return (
          <div
            key={tier.id}
            onMouseEnter={() => setHoveredTier(tier.id)}
            className={`bg-surface-container-lowest rounded-2xl p-space-lg flex flex-col justify-between gap-space-md transition-all duration-300 relative cursor-pointer ${
              isHovered
                ? 'border-2 border-[#D04A02] shadow-2xl -translate-y-2 ring-4 ring-[#D04A02]/10 z-20'
                : 'border border-outline-variant/40 shadow-sm hover:border-[#D04A02]/50'
            }`}
          >
            {/* Middle card always has the "MOST POPULAR" badge on top */}
            {isMiddle && (
              <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-[#D04A02] text-white font-label-mono-sm text-[10px] font-bold uppercase tracking-wider px-3.5 py-1 rounded-full shadow-md z-30 whitespace-nowrap">
                MOST POPULAR FOR SUVS &amp; TURBOS
              </div>
            )}

            <div className="flex flex-col gap-space-xs pt-1">
              <span
                className={`font-label-mono-sm text-xs uppercase font-bold transition-colors ${
                  isHovered ? 'text-[#D04A02]' : 'text-on-surface-variant'
                }`}
              >
                {tier.subtitle}
              </span>
              <h3 className="font-headline-md text-2xl font-bold text-on-surface">
                {tier.title}
              </h3>
              <div className="flex items-baseline gap-1 py-2">
                <span
                  className={`text-4xl font-bold font-label-mono-lg transition-colors ${
                    isHovered ? 'text-[#D04A02]' : 'text-on-surface'
                  }`}
                >
                  {tier.price}
                </span>
                <span className="text-xs text-on-surface-variant">/ vehicle audit</span>
              </div>
              <ul className="flex flex-col gap-2 font-body-sm text-xs text-on-surface-variant pt-2">
                {tier.features.map((feat, idx) => (
                  <li key={idx} className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-emerald-600 text-base shrink-0">
                      check_circle
                    </span>
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              href={tier.ctaHref}
              className={`w-full text-center py-3 font-bold text-sm rounded-xl transition-all duration-300 flex items-center justify-center gap-2 ${
                isHovered
                  ? 'bg-[#D04A02] text-white shadow-lg shadow-[#D04A02]/30 hover:bg-[#b83f00] scale-[1.02]'
                  : 'bg-surface-container-high text-on-surface hover:bg-surface-container-highest'
              }`}
            >
              <span>{tier.ctaText}</span>
              {isHovered && (
                <span className="material-symbols-outlined text-[16px] animate-pulse">
                  arrow_forward
                </span>
              )}
            </Link>
          </div>
        );
      })}
    </div>
  );
}
