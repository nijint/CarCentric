'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import BrandLogo from '@/components/BrandLogo';

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Close mobile menu whenever navigation path changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  const isBuyer = user?.role === 'buyer';
  const isInspector = user?.role === 'inspector';
  const isAdmin = user?.role === 'admin';

  return (
    <>
      {/* Top Fixed Header */}
      <header className="fixed top-0 left-0 w-full z-[100] bg-white/95 backdrop-blur-md shadow-sm border-b border-surface-container-high">
        <div className="h-16 sm:h-20 w-full px-3 sm:px-gutter-desktop flex items-center justify-between gap-2 sm:gap-space-md max-w-7xl mx-auto">
          {/* Brand Logo */}
          <div className="flex items-center gap-space-md min-w-0 flex-shrink">
            <BrandLogo size="md" showSubtitle={true} />

            <div className="hidden xl:flex items-center gap-space-xs px-space-sm py-space-xxs bg-surface-container rounded-full text-on-surface-variant font-label-mono-sm text-[11px] whitespace-nowrap">
              <span className="material-symbols-outlined text-primary text-[14px]">shuffle</span>
              <span>BLR • DEL-NCR • BOM • PNQ • HYD • COK</span>
            </div>
          </div>

          {/* Dynamic Desktop Nav Links - STRICT ROLE SEGREGATION */}
          <nav className="hidden lg:flex items-center gap-space-xs">
            {/* ================= GUEST NAV ================= */}
            {!user && (
              <>
                <Link
                  href="/"
                  className={`px-space-sm py-space-xs font-body-md text-sm rounded-lg transition-colors ${
                    pathname === '/'
                      ? 'bg-primary-container text-on-primary-container font-bold'
                      : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
                  }`}
                >
                  Home
                </Link>

                <Link
                  href="/sample-report"
                  className={`px-space-sm py-space-xs font-body-md text-sm rounded-lg transition-colors flex items-center gap-1.5 ${
                    pathname === '/sample-report' || pathname === '/report'
                      ? 'bg-primary-container text-on-primary-container font-bold'
                      : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">troubleshoot</span>
                  <span>Sample Report</span>
                </Link>

                <Link
                  href="/book"
                  className={`px-space-sm py-space-xs font-body-md text-sm rounded-lg transition-colors ${
                    pathname === '/book'
                      ? 'bg-primary-container text-on-primary-container font-bold'
                      : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
                  }`}
                >
                  Book Inspection
                </Link>

                <Link
                  href="/inspector/login"
                  className={`px-space-sm py-space-xs font-body-md text-sm rounded-lg transition-colors ${
                    pathname.startsWith('/inspector')
                      ? 'bg-primary-container text-on-primary-container font-bold'
                      : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
                  }`}
                >
                  Inspector Portal
                </Link>

                <Link
                  href="/admin/login"
                  className="px-2 py-1 text-xs font-label-mono-sm text-on-surface-variant hover:text-amber-800 transition-colors flex items-center gap-1"
                  title="Admin Command Center"
                >
                  <span className="material-symbols-outlined text-[14px]">shield</span>
                  <span>Admin</span>
                </Link>
              </>
            )}

            {/* ================= CLIENT / BUYER NAV ONLY ================= */}
            {isBuyer && (
              <>
                <Link
                  href="/"
                  className={`px-space-sm py-space-xs font-body-md text-sm rounded-lg transition-colors ${
                    pathname === '/'
                      ? 'bg-primary-container text-on-primary-container font-bold'
                      : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
                  }`}
                >
                  Home
                </Link>

                <Link
                  href="/dashboard"
                  className={`px-space-sm py-space-xs font-body-md text-sm rounded-lg transition-colors flex items-center gap-1.5 ${
                    pathname === '/dashboard' || pathname.startsWith('/dossier')
                      ? 'bg-primary-container text-on-primary-container font-bold'
                      : 'text-primary font-bold hover:bg-surface-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">dashboard</span>
                  <span>My Dashboard</span>
                </Link>

                <Link
                  href="/book"
                  className={`px-space-sm py-space-xs font-body-md text-sm rounded-lg transition-colors flex items-center gap-1.5 ${
                    pathname === '/book'
                      ? 'bg-primary-container text-on-primary-container font-bold'
                      : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">add_circle</span>
                  <span>Book Inspection</span>
                </Link>

                <Link
                  href="/sample-report"
                  className={`px-space-sm py-space-xs font-body-md text-sm rounded-lg transition-colors flex items-center gap-1.5 ${
                    pathname === '/sample-report' || pathname === '/report'
                      ? 'bg-primary-container text-on-primary-container font-bold'
                      : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">troubleshoot</span>
                  <span>Sample Report</span>
                </Link>
              </>
            )}

            {/* ================= INSPECTOR NAV ONLY ================= */}
            {isInspector && (
              <>
                <Link
                  href="/inspector-portal"
                  className={`px-space-sm py-space-xs font-body-md text-sm rounded-lg transition-colors flex items-center gap-1.5 ${
                    pathname === '/inspector-portal'
                      ? 'bg-primary-container text-on-primary-container font-bold'
                      : 'text-primary font-bold hover:bg-surface-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">assignment_turned_in</span>
                  <span>Inspector Hub</span>
                </Link>

                <Link
                  href="/field-workspace"
                  className={`px-space-sm py-space-xs font-body-md text-sm rounded-lg transition-colors flex items-center gap-1.5 ${
                    pathname === '/field-workspace'
                      ? 'bg-primary-container text-on-primary-container font-bold'
                      : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">engineering</span>
                  <span>Field Workspace</span>
                </Link>

                <Link
                  href="/sample-report"
                  className="px-space-sm py-space-xs font-body-md text-sm rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
                >
                  Sample Report
                </Link>
              </>
            )}

            {/* ================= SUPER ADMIN NAV ONLY ================= */}
            {isAdmin && (
              <>
                <Link
                  href="/admin"
                  className={`px-space-sm py-space-xs font-body-md text-sm rounded-lg transition-colors flex items-center gap-1.5 ${
                    pathname.startsWith('/admin')
                      ? 'bg-amber-800 text-white font-bold'
                      : 'bg-amber-100 text-amber-900 font-bold hover:bg-amber-200 border border-amber-300'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">admin_panel_settings</span>
                  <span>Operations Center</span>
                </Link>
                <Link
                  href="/admin?tab=orders"
                  className="px-space-sm py-space-xs font-body-md text-sm text-on-surface-variant hover:text-on-surface hover:bg-surface-container rounded-lg"
                >
                  All Orders
                </Link>
                <Link
                  href="/admin?tab=registrations"
                  className="px-space-sm py-space-xs font-body-md text-sm text-on-surface-variant hover:text-on-surface hover:bg-surface-container rounded-lg"
                >
                  Inspectors
                </Link>
                <Link
                  href="/sample-report"
                  className="px-space-sm py-space-xs font-body-md text-sm text-on-surface-variant hover:text-on-surface hover:bg-surface-container rounded-lg"
                >
                  Sample Report
                </Link>
              </>
            )}
          </nav>

          {/* Right Section: Compact on Mobile, Full on Desktop */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {user ? (
              <>
                {/* Mobile Compact User Pill */}
                <Link
                  href={isBuyer ? '/dashboard' : isInspector ? '/inspector-portal' : '/admin'}
                  className="flex items-center gap-1.5 px-2.5 py-1 bg-surface-container-low rounded-lg border border-outline-variant/40 text-xs font-bold md:hidden hover:bg-surface-container transition-colors"
                  title="My Account"
                >
                  <span className={`w-2 h-2 rounded-full flex-shrink-0 ${isAdmin ? 'bg-amber-600' : 'bg-emerald-600'}`}></span>
                  <span className="truncate max-w-[80px] text-on-surface">{user.name.split(' ')[0]}</span>
                </Link>

                {/* Desktop User Info & Logout Button */}
                <div className="hidden md:flex items-center gap-2">
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-surface-container-low rounded-xl border border-outline-variant/30">
                    <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${isAdmin ? 'bg-amber-600' : 'bg-emerald-600'}`}></span>
                    <div className="flex flex-col text-left">
                      <span className="font-headline-sm text-xs font-bold text-on-surface">
                        {user.name}
                      </span>
                      <span className={`font-label-mono-sm text-[10px] font-bold uppercase ${isAdmin ? 'text-amber-800' : 'text-primary'}`}>
                        {isAdmin ? 'Super Admin' : isBuyer ? 'Client Buyer' : 'Inspector'}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={handleLogout}
                    className="px-3 py-1.5 bg-surface-container text-on-surface-variant hover:text-rose-700 font-label-mono-sm text-xs font-bold rounded-lg transition-colors"
                    title="Log Out"
                  >
                    Logout
                  </button>
                </div>
              </>
            ) : (
              <>
                {/* Mobile Fast CTA */}
                <Link
                  href="/book"
                  className="sm:hidden px-3 py-1.5 bg-primary-container text-on-primary-container font-headline-sm text-xs font-bold rounded-lg hover:bg-primary transition-colors shadow-sm"
                >
                  Book
                </Link>

                {/* Tablet / Desktop Auth Links */}
                <div className="hidden sm:flex items-center gap-2">
                  <Link
                    href="/login"
                    className="px-space-md py-1.5 bg-surface-container text-on-surface font-headline-sm text-xs font-bold rounded-lg hover:bg-surface-container-high transition-colors"
                  >
                    Client Login
                  </Link>
                  <Link
                    href="/signup"
                    className="px-space-md py-1.5 bg-primary-container text-on-primary-container font-headline-sm text-xs font-bold rounded-lg hover:bg-primary transition-colors shadow-sm"
                  >
                    Sign Up
                  </Link>
                </div>
              </>
            )}

            {/* Mobile Menu Toggle Button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden flex items-center justify-center w-10 h-10 rounded-lg bg-surface-container text-on-surface hover:bg-surface-container-high transition-colors flex-shrink-0"
              aria-label={isMobileMenuOpen ? 'Close Navigation Menu' : 'Open Navigation Menu'}
            >
              <span className="material-symbols-outlined text-[24px]">
                {isMobileMenuOpen ? 'close' : 'menu'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Full Mobile Menu Overlay Sheet (ONLY SHOWS USER'S RELEVANT ROLE OPTIONS) */}
      {isMobileMenuOpen && (
        <div className="lg:hidden fixed inset-x-0 top-16 sm:top-20 bottom-16 z-[95] bg-white overflow-y-auto p-4 pb-12 flex flex-col gap-5 shadow-2xl border-t border-surface-container-high animate-in fade-in slide-in-from-top-2 duration-150">
          
          {/* User Account / Welcome Card */}
          {user ? (
            <div className="p-4 bg-surface-container-low rounded-xl border border-outline-variant/30 flex items-center justify-between gap-3 shadow-sm">
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm text-white flex-shrink-0 ${isAdmin ? 'bg-amber-600' : 'bg-primary'}`}>
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-bold text-sm text-on-surface truncate">{user.name}</span>
                  <span className={`text-[10px] font-bold uppercase tracking-wider ${isAdmin ? 'text-amber-800' : 'text-primary'}`}>
                    {isAdmin ? 'Super Admin' : isBuyer ? 'Client Buyer' : 'Diagnostic Inspector'}
                  </span>
                </div>
              </div>

              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  handleLogout();
                }}
                className="px-3 py-1.5 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg flex-shrink-0 transition-colors"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/login"
                onClick={() => setIsMobileMenuOpen(false)}
                className="py-2.5 text-center bg-surface-container font-bold text-sm text-on-surface rounded-xl hover:bg-surface-container-high transition-colors"
              >
                Client Login
              </Link>
              <Link
                href="/signup"
                onClick={() => setIsMobileMenuOpen(false)}
                className="py-2.5 text-center bg-primary text-white font-bold text-sm rounded-xl shadow-md transition-colors"
              >
                Sign Up Free
              </Link>
            </div>
          )}

          {/* ================= ROLE-SPECIFIC MENU SECTIONS ================= */}

          {/* 1. BUYER MENU (ONLY Client/Buyer options) */}
          {isBuyer && (
            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant px-1">
                Client Options
              </span>

              <Link
                href="/dashboard"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-between p-3.5 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors text-on-surface font-semibold"
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[22px] text-primary">dashboard</span>
                  <div className="flex flex-col">
                    <span>My Buyer Dashboard</span>
                    <span className="text-[11px] font-normal text-on-surface-variant">View ongoing &amp; completed vehicle inspections</span>
                  </div>
                </div>
                <span className="material-symbols-outlined text-[18px] text-on-surface-variant">chevron_right</span>
              </Link>

              <Link
                href="/book"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-between p-3.5 rounded-xl bg-primary-container/10 border border-primary/25 text-primary font-bold hover:bg-primary-container/20 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[22px] text-primary">add_circle</span>
                  <div className="flex flex-col">
                    <span>Book New Inspection</span>
                    <span className="text-[11px] font-normal text-on-surface-variant">210-point mechanical verification</span>
                  </div>
                </div>
                <span className="text-xs bg-primary text-white px-2 py-0.5 rounded-full font-bold whitespace-nowrap">
                  From ₹1,499
                </span>
              </Link>

              <Link
                href="/sample-report"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors text-on-surface font-semibold"
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[20px] text-primary">troubleshoot</span>
                  <span>Sample Audit Dossier</span>
                </div>
                <span className="text-[11px] text-on-surface-variant font-mono font-medium">210 Points</span>
              </Link>

              <Link
                href="/"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 p-3 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors text-on-surface font-semibold"
              >
                <span className="material-symbols-outlined text-[20px] text-on-surface-variant">home</span>
                <span>Home Page</span>
              </Link>
            </div>
          )}

          {/* 2. INSPECTOR MENU (ONLY Inspector options) */}
          {isInspector && (
            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant px-1">
                Inspector Console
              </span>

              <Link
                href="/inspector-portal"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-between p-3.5 rounded-xl bg-primary-container/10 border border-primary/25 text-primary font-bold hover:bg-primary-container/20 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[22px] text-primary">assignment_turned_in</span>
                  <div className="flex flex-col">
                    <span>Inspector Hub</span>
                    <span className="text-[11px] font-normal text-on-surface-variant">Active vehicle dispatch queue</span>
                  </div>
                </div>
                <span className="material-symbols-outlined text-[18px] text-primary">chevron_right</span>
              </Link>

              <Link
                href="/field-workspace"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-between p-3.5 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors text-on-surface font-semibold"
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[22px] text-on-surface-variant">engineering</span>
                  <div className="flex flex-col">
                    <span>Field Technician Console</span>
                    <span className="text-[11px] font-normal text-on-surface-variant">210-point digital checklist &amp; OBD</span>
                  </div>
                </div>
                <span className="material-symbols-outlined text-[18px] text-on-surface-variant">chevron_right</span>
              </Link>

              <Link
                href="/sample-report"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 p-3 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors text-on-surface font-semibold"
              >
                <span className="material-symbols-outlined text-[20px] text-on-surface-variant">troubleshoot</span>
                <span>Sample Audit Dossier</span>
              </Link>

              <Link
                href="/"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 p-3 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors text-on-surface font-semibold"
              >
                <span className="material-symbols-outlined text-[20px] text-on-surface-variant">home</span>
                <span>Home Page</span>
              </Link>
            </div>
          )}

          {/* 3. ADMIN MENU (ONLY Admin options) */}
          {isAdmin && (
            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-900 px-1">
                Admin Operations
              </span>

              <Link
                href="/admin"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-between p-3.5 rounded-xl bg-amber-50 border border-amber-300 hover:bg-amber-100 transition-colors text-amber-900 font-bold"
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[22px] text-amber-800">admin_panel_settings</span>
                  <div className="flex flex-col">
                    <span>Operations Command Center</span>
                    <span className="text-[11px] font-normal text-amber-800">Fleet dispatch, analytics &amp; diagnostics</span>
                  </div>
                </div>
                <span className="text-[10px] font-bold bg-amber-200 text-amber-900 px-2 py-0.5 rounded">ADMIN</span>
              </Link>

              <Link
                href="/admin?tab=orders"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors text-on-surface font-semibold"
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[20px] text-on-surface-variant">list_alt</span>
                  <span>All Inspection Orders</span>
                </div>
                <span className="material-symbols-outlined text-[18px] text-on-surface-variant">chevron_right</span>
              </Link>

              <Link
                href="/admin?tab=registrations"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors text-on-surface font-semibold"
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[20px] text-on-surface-variant">engineering</span>
                  <span>Inspector Applicants</span>
                </div>
                <span className="material-symbols-outlined text-[18px] text-on-surface-variant">chevron_right</span>
              </Link>

              <Link
                href="/"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 p-3 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors text-on-surface font-semibold"
              >
                <span className="material-symbols-outlined text-[20px] text-on-surface-variant">home</span>
                <span>Home Page</span>
              </Link>
            </div>
          )}

          {/* 4. GUEST MENU (Public & login options only) */}
          {!user && (
            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant px-1">
                Explore Platform
              </span>

              <Link
                href="/book"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-between p-3.5 rounded-xl bg-primary-container/10 border border-primary/25 text-primary font-bold hover:bg-primary-container/20 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[22px] text-primary">add_circle</span>
                  <div className="flex flex-col">
                    <span>Book Inspection</span>
                    <span className="text-[11px] font-normal text-on-surface-variant">210-point on-site mechanical audit</span>
                  </div>
                </div>
                <span className="text-xs bg-primary text-white px-2 py-0.5 rounded-full font-bold">
                  From ₹1,499
                </span>
              </Link>

              <Link
                href="/sample-report"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors text-on-surface font-semibold"
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[20px] text-primary">troubleshoot</span>
                  <span>Sample Audit Dossier</span>
                </div>
                <span className="text-[11px] text-on-surface-variant font-mono font-medium">210 Points</span>
              </Link>

              <Link
                href="/"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 p-3 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors text-on-surface font-semibold"
              >
                <span className="material-symbols-outlined text-[20px] text-on-surface-variant">home</span>
                <span>Home Page</span>
              </Link>

              <div className="pt-2 border-t border-surface-container-high flex flex-col gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant px-1">
                  Technician Operations
                </span>
                <Link
                  href="/inspector/login"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors text-on-surface font-semibold text-sm"
                >
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-[20px] text-on-surface-variant">engineering</span>
                    <span>Inspector Terminal Login</span>
                  </div>
                  <span className="material-symbols-outlined text-[18px] text-on-surface-variant">chevron_right</span>
                </Link>
                <Link
                  href="/inspector/register"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors text-on-surface font-semibold text-sm"
                >
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-[20px] text-on-surface-variant">person_add</span>
                    <span>Apply as Certified Inspector</span>
                  </div>
                  <span className="material-symbols-outlined text-[18px] text-on-surface-variant">chevron_right</span>
                </Link>
              </div>
            </div>
          )}

          {/* Active Cities Strip */}
          <div className="mt-auto pt-4 border-t border-surface-container-high flex flex-col gap-1 text-center text-xs text-on-surface-variant font-mono">
            <span className="font-bold text-on-surface text-[11px]">ACTIVE CITY HUBS</span>
            <span>BLR • DEL-NCR • BOM • PNQ • HYD • COK</span>
          </div>
        </div>
      )}

      {/* Persistent Mobile Bottom Navigation Bar (ROLE-TAILORED) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-[100] bg-white/95 backdrop-blur-md border-t border-surface-container-high shadow-[0_-2px_10px_rgba(0,0,0,0.06)] px-2 py-1.5 flex items-center justify-around h-16">
        {/* Item 1: Home */}
        <Link
          href="/"
          className={`flex flex-col items-center justify-center py-1 px-3 rounded-lg transition-colors ${
            pathname === '/' ? 'text-primary font-bold' : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[22px]">home</span>
          <span className="text-[10px] font-medium">Home</span>
        </Link>

        {/* Item 2: Primary Role Action */}
        {isInspector ? (
          <Link
            href="/field-workspace"
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all shadow-sm ${
              pathname === '/field-workspace'
                ? 'bg-primary text-white font-bold scale-105'
                : 'bg-primary-container text-on-primary-container font-bold'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">engineering</span>
            <span className="text-[10px]">Field</span>
          </Link>
        ) : isAdmin ? (
          <Link
            href="/admin?tab=orders"
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all shadow-sm ${
              pathname.includes('orders')
                ? 'bg-amber-800 text-white font-bold scale-105'
                : 'bg-amber-700 text-white font-bold'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">list_alt</span>
            <span className="text-[10px]">Orders</span>
          </Link>
        ) : (
          <Link
            href="/book"
            className={`flex flex-col items-center justify-center py-1 px-4 rounded-xl transition-all shadow-sm ${
              pathname === '/book'
                ? 'bg-primary text-white font-bold scale-105'
                : 'bg-primary-container text-on-primary-container font-bold'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">add_circle</span>
            <span className="text-[10px]">Book</span>
          </Link>
        )}

        {/* Item 3: Sample Report */}
        <Link
          href="/sample-report"
          className={`flex flex-col items-center justify-center py-1 px-3 rounded-lg transition-colors ${
            pathname === '/sample-report' || pathname === '/report'
              ? 'text-primary font-bold'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[22px]">troubleshoot</span>
          <span className="text-[10px] font-medium">Report</span>
        </Link>

        {/* Item 4: Role Portal */}
        {isBuyer && (
          <Link
            href="/dashboard"
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-lg transition-colors ${
              pathname === '/dashboard' ? 'text-primary font-bold' : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[22px]">dashboard</span>
            <span className="text-[10px] font-medium">Dashboard</span>
          </Link>
        )}

        {isInspector && (
          <Link
            href="/inspector-portal"
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-lg transition-colors ${
              pathname === '/inspector-portal' ? 'text-primary font-bold' : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[22px]">assignment_turned_in</span>
            <span className="text-[10px] font-medium">Hub</span>
          </Link>
        )}

        {isAdmin && (
          <Link
            href="/admin"
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-lg transition-colors ${
              pathname === '/admin' ? 'text-amber-800 font-bold' : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[22px]">admin_panel_settings</span>
            <span className="text-[10px] font-medium">Admin</span>
          </Link>
        )}

        {!user && (
          <Link
            href="/login"
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-lg transition-colors ${
              pathname === '/login' ? 'text-primary font-bold' : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[22px]">login</span>
            <span className="text-[10px] font-medium">Login</span>
          </Link>
        )}

        {/* Item 5: Menu Toggle */}
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className={`flex flex-col items-center justify-center py-1 px-3 rounded-lg transition-colors ${
            isMobileMenuOpen ? 'text-primary font-bold' : 'text-on-surface-variant hover:text-on-surface'
          }`}
          aria-label={isMobileMenuOpen ? 'Close Menu' : 'Open Menu'}
        >
          <span className="material-symbols-outlined text-[22px]">
            {isMobileMenuOpen ? 'close' : 'menu'}
          </span>
          <span className="text-[10px] font-medium">{isMobileMenuOpen ? 'Close' : 'Menu'}</span>
        </button>
      </nav>
    </>
  );
}
