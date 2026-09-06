'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

export default function AdminLoginPage() {
  const router = useRouter();
  const { signIn, signOut } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    const res = await signIn(email, password);

    if (res.success) {
      if (res.role === 'admin') {
        router.push('/admin');
      } else {
        await signOut();
        setErrorMsg('Access Denied: This account does not have administrative privileges.');
        setLoading(false);
      }
    } else {
      setErrorMsg(res.error || 'Authentication failed. Invalid administrator credentials.');
      setLoading(false);
    }
  };

  return (
    <div className="w-full min-h-[calc(100vh-5rem)] bg-surface py-space-2xl px-gutter-desktop flex items-center justify-center">
      <div className="max-w-md w-full flex flex-col gap-space-md">
        
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between text-xs font-label-mono-sm">
          <Link
            href="/"
            className="text-on-surface-variant hover:text-primary transition-colors flex items-center gap-1 font-semibold"
          >
            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
            <span>Back to Public Site</span>
          </Link>
          <span className="text-amber-800 font-bold flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]">shield</span>
            <span>INTERNAL USE ONLY</span>
          </span>
        </div>

        {/* Main Card */}
        <div className="bg-surface-container-lowest rounded-2xl border border-amber-300 shadow-2xl overflow-hidden p-space-xl flex flex-col gap-space-lg">
          <div className="flex flex-col gap-1 border-b border-outline-variant/20 pb-4">
            <div className="flex items-center justify-between">
              <span className="font-label-mono-sm text-xs font-bold text-amber-800 uppercase tracking-widest flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px]">admin_panel_settings</span>
                <span>CENTRAL OPERATIONS COMMAND</span>
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-label-mono-sm font-bold bg-amber-100 text-amber-900 border border-amber-300 uppercase">
                Staff Gate
              </span>
            </div>
            <h1 className="font-headline-md text-2xl font-bold text-on-surface">Admin Portal Sign In</h1>
            <p className="font-body-sm text-xs text-on-surface-variant">
              Full privileges to inspect database records, review inspector applications, dispatch field orders, and adjust system settings.
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-300 rounded-lg text-rose-900 text-xs font-body-sm flex items-start gap-2">
              <span className="material-symbols-outlined text-[16px] text-rose-700 shrink-0 mt-0.5">error</span>
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleAdminLogin} className="flex flex-col gap-space-md">
            <div className="flex flex-col gap-1">
              <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                Administrative Email
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="admin@carcentric.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-body-md text-sm text-on-surface focus:outline-none focus:border-amber-700 font-medium"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                Root Security Password
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-body-md text-sm text-on-surface focus:outline-none focus:border-amber-700"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-amber-800 text-white font-headline-sm font-bold text-sm rounded-lg hover:bg-amber-900 transition-colors shadow-md shadow-amber-900/20 flex items-center justify-center gap-2 mt-2 disabled:opacity-50"
            >
              {loading ? (
                <span>Validating Admin Session...</span>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[18px]">verified_user</span>
                  <span>Authenticate Admin Session</span>
                </>
              )}
            </button>
          </form>

          {/* Links */}
          <div className="border-t border-outline-variant/30 pt-space-md flex items-center justify-between text-xs font-label-mono-sm text-on-surface-variant">
            <Link href="/login" className="hover:text-primary transition-colors">
              ← Client Login
            </Link>
            <Link href="/inspector/login" className="hover:text-primary transition-colors">
              Inspector Login →
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
