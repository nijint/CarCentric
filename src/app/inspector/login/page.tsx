'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

function InspectorLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get('email') || '';

  const { signIn } = useAuth();

  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleInspectorLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    const res = await signIn(email, password);

    if (res.success) {
      if (res.role === 'admin') {
        router.push('/admin');
      } else if (res.role === 'inspector') {
        router.push('/inspector-portal');
      } else {
        router.push('/dashboard');
      }
    } else {
      setErrorMsg(res.error || 'Invalid credentials. Please verify your inspector account.');
      setLoading(false);
    }
  };

  return (
    <div className="w-full min-h-[calc(100vh-5rem)] bg-surface py-space-2xl px-gutter-desktop flex items-center justify-center">
      <div className="max-w-md w-full flex flex-col gap-space-md">
        
        {/* Navigation Switcher */}
        <div className="bg-surface-container-low p-2 rounded-xl border border-outline-variant/30 flex items-center justify-between text-xs font-label-mono-sm">
          <div className="flex items-center gap-1.5 text-primary font-bold px-2 py-1 bg-primary/10 rounded-lg">
            <span className="material-symbols-outlined text-[16px]">engineering</span>
            <span>Inspector Terminal</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-on-surface-variant hover:text-primary transition-colors flex items-center gap-1 font-semibold"
            >
              <span className="material-symbols-outlined text-[15px]">person</span>
              <span>Client Login →</span>
            </Link>
            <span className="text-outline-variant/40">|</span>
            <Link
              href="/admin/login"
              className="text-on-surface-variant hover:text-amber-800 transition-colors flex items-center gap-1 font-semibold"
            >
              <span className="material-symbols-outlined text-[15px]">admin_panel_settings</span>
              <span>Admin →</span>
            </Link>
          </div>
        </div>

        {/* Main Card */}
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 shadow-xl overflow-hidden p-space-xl flex flex-col gap-space-lg">
          <div className="flex flex-col gap-1 border-b border-outline-variant/20 pb-4">
            <div className="flex items-center justify-between">
              <span className="font-label-mono-sm text-xs font-bold text-primary uppercase tracking-widest flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                FIELD TECHNICIAN ACCESS
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-label-mono-sm font-bold bg-surface-container text-on-surface-variant border border-outline-variant/30 uppercase">
                Enterprise Verified Portal
              </span>
            </div>
            <h1 className="font-headline-md text-2xl font-bold text-on-surface">Field Inspector Sign In</h1>
            <p className="font-body-sm text-xs text-on-surface-variant">
              Sign in to manage assigned inspections, access OBD diagnostic checklists, and view dispatch assignments.
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-300 rounded-lg text-rose-900 text-xs font-body-sm flex items-start gap-2">
              <span className="material-symbols-outlined text-[16px] text-rose-700 shrink-0 mt-0.5">error</span>
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleInspectorLogin} className="flex flex-col gap-space-md">
            <div className="flex flex-col gap-1.5">
              <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                Registered Inspector Email *
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="inspector@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-body-md text-sm font-medium text-on-surface focus:outline-none focus:border-primary"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                Account Password *
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 pr-10 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-body-md text-sm text-on-surface focus:outline-none focus:border-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-2.5 text-on-surface-variant hover:text-primary transition-colors"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-primary-container text-on-primary-container font-headline-sm font-bold text-sm rounded-lg hover:bg-primary transition-colors shadow-md shadow-primary/20 flex items-center justify-center gap-2 mt-2 disabled:opacity-50"
            >
              {loading ? (
                <span>Authenticating Technician...</span>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[18px]">build</span>
                  <span>Log In to Inspector Dispatch Hub</span>
                </>
              )}
            </button>
          </form>

          {/* Registration Promo */}
          <div className="border-t border-outline-variant/30 pt-space-md bg-surface-container-low/40 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex flex-col">
              <span className="font-headline-sm text-xs font-bold text-on-surface">Not an onboarded inspector?</span>
              <span className="font-body-sm text-[11px] text-on-surface-variant">Submit your credentials for verification.</span>
            </div>
            <Link
              href="/inspector/register"
              className="px-3.5 py-2 bg-primary text-on-primary font-headline-sm text-xs font-bold rounded-lg hover:bg-primary-container hover:text-on-primary-container transition-colors shrink-0 shadow-sm"
            >
              Apply as Inspector →
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}

export default function InspectorLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full min-h-[calc(100vh-5rem)] flex items-center justify-center font-label-mono-sm text-xs">
          Loading inspector terminal...
        </div>
      }
    >
      <InspectorLoginContent />
    </Suspense>
  );
}
