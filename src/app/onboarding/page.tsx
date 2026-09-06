'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function OnboardingPage() {
  const [submitted, setSubmitted] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [expYears, setExpYears] = useState('6');
  const [oemHistory, setOemHistory] = useState('Hyundai Dealership Service Center (4 yrs)');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="w-full min-h-screen bg-surface py-space-2xl px-gutter-desktop">
      <div className="max-w-4xl mx-auto flex flex-col gap-space-lg">
        {/* Recruitment Hero Banner */}
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-space-xl shadow-xl flex flex-col gap-space-md">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary-fixed text-on-primary-fixed rounded-full font-label-mono-sm text-xs font-bold w-fit uppercase tracking-wider">
            <span className="material-symbols-outlined text-[16px]">engineering</span>
            JOIN INDIA&apos;S ELITE DIAGNOSTIC NETWORK
          </div>
          <h1 className="font-headline-lg text-3xl md:text-4xl font-bold text-on-surface">
            Earn Up to ₹85,000 / Month as a Certified Vehicle Auditor
          </h1>
          <p className="font-body-lg text-base text-on-surface-variant max-w-2xl">
            We are recruiting experienced automotive technicians, ITI mechanics, and OEM dealership service advisors across Bengaluru, NCR, Mumbai, Pune, and Hyderabad. Flexible field schedules with guaranteed weekly payouts.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-space-sm pt-space-xs font-label-mono-sm text-xs">
            <div className="p-3 bg-surface-container-low rounded-xl border border-outline-variant/30 flex flex-col">
              <span className="text-on-surface-variant text-[10px] uppercase">EARNINGS POTENTIAL</span>
              <strong className="text-lg font-bold text-primary font-label-mono-lg">₹750 – ₹1,800 / audit</strong>
            </div>
            <div className="p-3 bg-surface-container-low rounded-xl border border-outline-variant/30 flex flex-col">
              <span className="text-on-surface-variant text-[10px] uppercase">PAYOUT FREQUENCY</span>
              <strong className="text-lg font-bold text-on-surface font-label-mono-lg">Direct Bank Transfer Weekly</strong>
            </div>
            <div className="p-3 bg-surface-container-low rounded-xl border border-outline-variant/30 flex flex-col">
              <span className="text-on-surface-variant text-[10px] uppercase">EQUIPMENT SUPPORT</span>
              <strong className="text-lg font-bold text-emerald-700 font-label-mono-lg">ISO Scanner Subsidies</strong>
            </div>
          </div>
        </div>

        {/* Application Form */}
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-space-xl shadow-xl flex flex-col gap-space-lg">
          <div className="flex flex-col gap-1 border-b border-outline-variant/30 pb-space-sm">
            <h2 className="font-headline-md text-2xl font-bold text-on-surface">
              Inspector Verification &amp; Onboarding Form
            </h2>
            <p className="font-body-sm text-xs text-on-surface-variant">
              Fill out your technical background to schedule a 30-minute practical diagnostic screening test.
            </p>
          </div>

          {!submitted ? (
            <form onSubmit={handleSubmit} className="flex flex-col gap-space-lg">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
                <div className="flex flex-col gap-1.5">
                  <label className="font-label-mono-sm text-xs text-on-surface font-bold uppercase">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Rajesh Varma"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="px-3.5 py-2.5 bg-surface-container-low border border-outline-variant/40 rounded-lg font-body-md text-sm font-bold text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-label-mono-sm text-xs text-on-surface font-bold uppercase">
                    Mobile Phone (+91) *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="px-3.5 py-2.5 bg-surface-container-low border border-outline-variant/40 rounded-lg font-label-mono-md text-sm font-bold text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-label-mono-sm text-xs text-on-surface font-bold uppercase">
                    Operating City *
                  </label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="px-3.5 py-2.5 bg-surface-container-low border border-outline-variant/40 rounded-lg font-body-md text-sm font-bold text-on-surface focus:outline-none focus:border-primary"
                  >
                    <option value="Bengaluru">Bengaluru</option>
                    <option value="Delhi-NCR">Delhi NCR</option>
                    <option value="Mumbai">Mumbai</option>
                    <option value="Pune">Pune</option>
                    <option value="Hyderabad">Hyderabad</option>
                    <option value="Kochi">Kochi</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-label-mono-sm text-xs text-on-surface font-bold uppercase">
                    Years of Automotive Experience *
                  </label>
                  <input
                    type="number"
                    required
                    min={3}
                    placeholder="5"
                    value={expYears}
                    onChange={(e) => setExpYears(e.target.value)}
                    className="px-3.5 py-2.5 bg-surface-container-low border border-outline-variant/40 rounded-lg font-label-mono-md text-sm font-bold text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="flex flex-col gap-1.5 md:col-span-2">
                  <label className="font-label-mono-sm text-xs text-on-surface font-bold uppercase">
                    Previous OEM Dealership or Workshop History *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Maruti Suzuki NEXA Senior Tech (3 yrs), Bosch Car Service (2 yrs)"
                    value={oemHistory}
                    onChange={(e) => setOemHistory(e.target.value)}
                    className="px-3.5 py-2.5 bg-surface-container-low border border-outline-variant/40 rounded-lg font-body-md text-sm font-bold text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              {/* Toolkit Checkboxes */}
              <div className="flex flex-col gap-2 p-space-md bg-surface-container-low rounded-xl border border-outline-variant/30">
                <span className="font-label-mono-sm text-xs font-bold text-on-surface uppercase">
                  REQUIRED DIAGNOSTIC TOOLKIT DECLARATION
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-body-sm text-xs text-on-surface">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" defaultChecked className="rounded text-primary focus:ring-0" />
                    <span>OBD-II Bluetooth Scanner (Launch / Autel / Thinkcar)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" defaultChecked className="rounded text-primary focus:ring-0" />
                    <span>Digital Ultrasonic Paint Depth Micrometer (0-2000 µm)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" defaultChecked className="rounded text-primary focus:ring-0" />
                    <span>Hydraulic Trolley Jack &amp; Safety Jack Stands</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" defaultChecked className="rounded text-primary focus:ring-0" />
                    <span>Valid Two-Wheeler / Four-Wheeler Driving License</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-space-xl py-3.5 bg-primary-container text-on-primary-container font-headline-sm font-bold text-sm rounded-lg hover:bg-primary transition-colors flex items-center gap-2 shadow-md shadow-primary/20"
                >
                  <span className="material-symbols-outlined text-[20px]">send</span>
                  <span>Submit Inspector Certification Application</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="p-space-xl bg-emerald-50 border border-emerald-200 rounded-xl flex flex-col items-center text-center gap-space-md">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center">
                <span className="material-symbols-outlined text-[36px]">task_alt</span>
              </div>
              <h3 className="font-headline-md text-2xl font-bold text-emerald-950">
                Application Received Successfully!
              </h3>
              <p className="font-body-md text-sm text-emerald-800 max-w-md">
                Our Bengaluru Technical Operations team will review your credentials ({expYears} yrs exp) and call you within 24 hours to schedule your hands-on appraisal test.
              </p>
              <Link
                href="/inspector-portal"
                className="px-space-lg py-2.5 bg-emerald-800 text-white font-headline-sm text-xs font-bold rounded-lg hover:bg-emerald-900 transition-colors"
              >
                Preview Inspector Operations Portal
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
