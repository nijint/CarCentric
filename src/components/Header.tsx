'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  return (
    <header className="fixed top-0 left-0 w-full z-50 bg-surface/90 backdrop-blur-md shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-b border-surface-container-high">
      <div className="h-20 w-full px-gutter-desktop flex items-center justify-between gap-space-md">
        {/* Brand Logo */}
        <div className="flex items-center gap-space-lg">
          <Link href="/" className="flex items-center gap-space-sm group">
            <div className="w-9 h-9 rounded-lg bg-primary-container flex items-center justify-center text-on-primary-container font-headline-sm font-bold shadow-sm">
              CC
            </div>
            <div className="flex flex-col">
              <span className="font-headline-sm text-headline-sm text-on-surface tracking-tight uppercase group-hover:text-primary transition-colors">
                CarCentric
              </span>
              <span className="font-label-mono-sm text-[10px] text-on-surface-variant uppercase tracking-wider">
                Forensic Vehicle Audit
              </span>
            </div>
          </Link>

          <div className="hidden xl:flex items-center gap-space-xs px-space-sm py-space-xxs bg-surface-container rounded-full text-on-surface-variant font-label-mono-sm text-[11px]">
            <span className="material-symbols-outlined text-primary text-[14px]">shuffle</span>
            <span>BLR • DEL-NCR • BOM • PNQ • HYD • COK</span>
          </div>
        </div>

        {/* Dynamic Desktop Nav Links - Role-Tailored */}
        <nav className="hidden lg:flex items-center gap-space-xs">
          {/* ================= GUEST / FIRST-TIME USER NAV ================= */}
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
                href="/admin"
                className="px-2 py-1 text-xs font-label-mono-sm text-on-surface-variant hover:text-amber-800 transition-colors flex items-center gap-1"
                title="Admin Command Center"
              >
                <span className="material-symbols-outlined text-[14px]">shield</span>
                <span>Admin</span>
              </Link>
            </>
          )}

          {/* ================= CLIENT / BUYER NAV ================= */}
          {user?.role === 'buyer' && (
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
                <span>My Buyer Dashboard</span>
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
            </>
          )}

          {/* ================= INSPECTOR NAV ================= */}
          {user?.role === 'inspector' && (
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
            </>
          )}

          {/* ================= SUPER ADMIN NAV ================= */}
          {user?.role === 'admin' && (
            <Link
              href="/admin"
              className={`px-space-sm py-space-xs font-body-md text-sm rounded-lg transition-colors flex items-center gap-1.5 ${
                pathname.startsWith('/admin')
                  ? 'bg-amber-800 text-white font-bold'
                  : 'bg-amber-100 text-amber-900 font-bold hover:bg-amber-200 border border-amber-300'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">admin_panel_settings</span>
              <span>Admin Operations Center</span>
            </Link>
          )}
        </nav>

        {/* Right Auth Bar */}
        <div className="flex items-center gap-space-sm">
          {user ? (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-surface-container-low rounded-xl border border-outline-variant/30">
                <span className={`w-2.5 h-2.5 rounded-full ${user.role === 'admin' ? 'bg-amber-600' : 'bg-emerald-600'}`}></span>
                <div className="flex flex-col text-left">
                  <span className="font-headline-sm text-xs font-bold text-on-surface">
                    {user.name}
                  </span>
                  <span className={`font-label-mono-sm text-[10px] font-bold uppercase ${user.role === 'admin' ? 'text-amber-800' : 'text-primary'}`}>
                    {user.role === 'admin' ? 'Super Admin' : user.role === 'buyer' ? 'Client' : 'Inspector'}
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
          ) : (
            <div className="flex items-center gap-2">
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
          )}

          {/* Mobile menu toggle */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="lg:hidden p-2 text-on-surface-variant hover:text-on-surface rounded-lg"
          >
            <span className="material-symbols-outlined text-[24px]">
              {isMobileMenuOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Drawer - Role Tailored */}
      {isMobileMenuOpen && (
        <div className="lg:hidden bg-surface-container-lowest border-b border-surface-container-high px-gutter-desktop py-4 flex flex-col gap-2 shadow-xl">
          {/* Guest Drawer */}
          {!user && (
            <>
              <Link href="/" onClick={() => setIsMobileMenuOpen(false)} className="px-4 py-2 text-sm text-on-surface">
                Home
              </Link>
              <Link href="/sample-report" onClick={() => setIsMobileMenuOpen(false)} className="px-4 py-2 text-sm text-primary font-semibold flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px]">troubleshoot</span>
                <span>Sample Report Preview</span>
              </Link>
              <Link href="/book" onClick={() => setIsMobileMenuOpen(false)} className="px-4 py-2 text-sm text-on-surface">
                Book Inspection
              </Link>
              <Link href="/login" onClick={() => setIsMobileMenuOpen(false)} className="px-4 py-2 text-sm font-bold text-primary">
                Client Buyer Login
              </Link>
              <Link href="/inspector/login" onClick={() => setIsMobileMenuOpen(false)} className="px-4 py-2 text-sm font-bold text-on-surface-variant">
                Inspector Terminal Login
              </Link>
              <Link href="/admin" onClick={() => setIsMobileMenuOpen(false)} className="px-4 py-2 text-sm font-bold text-amber-800">
                Admin Command Center
              </Link>
              <Link href="/signup" onClick={() => setIsMobileMenuOpen(false)} className="mt-2 text-center py-2.5 bg-primary text-on-primary font-bold rounded-lg">
                Create Client Account
              </Link>
            </>
          )}

          {/* Client Drawer */}
          {user?.role === 'buyer' && (
            <>
              <Link href="/" onClick={() => setIsMobileMenuOpen(false)} className="px-4 py-2 text-sm text-on-surface">
                Home
              </Link>
              <Link href="/dashboard" onClick={() => setIsMobileMenuOpen(false)} className="px-4 py-2 text-sm font-bold text-primary flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px]">dashboard</span>
                <span>My Buyer Dashboard</span>
              </Link>
              <Link href="/book" onClick={() => setIsMobileMenuOpen(false)} className="px-4 py-2 text-sm text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px]">add_circle</span>
                <span>Book New Inspection</span>
              </Link>
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  handleLogout();
                }}
                className="mt-2 text-left px-4 py-2 text-sm font-bold text-rose-700 bg-surface-container rounded-lg"
              >
                Sign Out ({user.name})
              </button>
            </>
          )}

          {/* Inspector Drawer */}
          {user?.role === 'inspector' && (
            <>
              <Link href="/inspector-portal" onClick={() => setIsMobileMenuOpen(false)} className="px-4 py-2 text-sm font-bold text-primary flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px]">assignment_turned_in</span>
                <span>Inspector Hub</span>
              </Link>
              <Link href="/field-workspace" onClick={() => setIsMobileMenuOpen(false)} className="px-4 py-2 text-sm text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px]">engineering</span>
                <span>Field Workspace (Checklist)</span>
              </Link>
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  handleLogout();
                }}
                className="mt-2 text-left px-4 py-2 text-sm font-bold text-rose-700 bg-surface-container rounded-lg"
              >
                Sign Out ({user.name})
              </button>
            </>
          )}

          {/* Admin Drawer */}
          {user?.role === 'admin' && (
            <>
              <Link href="/admin" onClick={() => setIsMobileMenuOpen(false)} className="px-4 py-2 text-sm font-bold text-amber-900 bg-amber-50 rounded-lg flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px]">admin_panel_settings</span>
                <span>Admin Operations Center</span>
              </Link>
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  handleLogout();
                }}
                className="mt-2 text-left px-4 py-2 text-sm font-bold text-rose-700 bg-surface-container rounded-lg"
              >
                Sign Out ({user.name})
              </button>
            </>
          )}
        </div>
      )}
    </header>
  );
}
