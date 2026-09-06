'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

export default function ClientLoginPage() {
  const router = useRouter();
  const { signIn } = useAuth();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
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
      setErrorMsg(res.error || 'Failed to sign in. Please check your credentials.');
      setLoading(false);
    }
  };

  return (
    <div className="w-full min-h-[calc(100vh-5rem)] bg-surface py-space-2xl px-gutter-desktop flex items-center justify-center">
      <div className="max-w-md w-full flex flex-col gap-space-md">
        
        {/* Navigation Link Bar */}
        <div className="bg-surface-container-low p-2 rounded-xl border border-outline-variant/30 flex items-center justify-between text-xs font-label-mono-sm">
          <div className="flex items-center gap-1.5 text-primary font-bold px-2 py-1 bg-primary-container/40 rounded-lg">
            <span className="material-symbols-outlined text-[16px]">person</span>
            <span>Buyer Portal</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/inspector/login"
              className="text-on-surface-variant hover:text-primary transition-colors flex items-center gap-1 font-semibold"
            >
              <span className="material-symbols-outlined text-[15px]">engineering</span>
              <span>Inspector Login →</span>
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
            <span className="font-label-mono-sm text-xs font-bold text-primary uppercase tracking-widest">
              CLIENT / BUYER AUTHENTICATION
            </span>
            <h1 className="font-headline-md text-2xl font-bold text-on-surface">Sign In to Your Buyer Account</h1>
            <p className="font-body-sm text-xs text-on-surface-variant">
              Access your requested vehicle inspections, report dossiers, and price negotiation advice.
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-300 rounded-lg text-rose-900 text-xs font-body-sm flex items-start gap-2">
              <span className="material-symbols-outlined text-[16px] text-rose-700 shrink-0 mt-0.5">error</span>
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="flex flex-col gap-space-md">
            <div className="flex flex-col gap-1.5">
              <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                Email Address *
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="your.email@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-body-md text-sm focus:outline-none focus:border-primary font-medium text-on-surface"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold flex items-center justify-between">
                <span>Password *</span>
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-body-md text-sm focus:outline-none focus:border-primary text-on-surface"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-primary-container text-on-primary-container font-headline-sm font-bold text-sm rounded-lg hover:bg-primary transition-colors shadow-md shadow-primary/20 flex items-center justify-center gap-2 mt-2 disabled:opacity-50"
            >
              {loading ? (
                <span>Verifying JWT Session...</span>
              ) : (
                <>
                  <span>Sign In as Client</span>
                  <span className="material-symbols-outlined text-[18px]">login</span>
                </>
              )}
            </button>
          </form>

          {/* Footer Navigation */}
          <div className="border-t border-outline-variant/30 pt-space-md flex flex-col items-center gap-2 text-center">
            <span className="font-body-sm text-xs text-on-surface-variant">
              Don&apos;t have a Client account yet?{' '}
              <Link href="/signup" className="font-bold text-primary underline hover:text-primary-container">
                Create Free Buyer Account
              </Link>
            </span>
          </div>
        </div>

        {/* Security Notice */}
        <div className="p-3 bg-surface-container-lowest rounded-xl border border-outline-variant/20 flex items-center justify-between text-xs font-label-mono-sm text-on-surface-variant">
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-primary text-[16px]">lock</span>
            <span>Secured via Supabase JWT Bearer Auth</span>
          </div>
          <span className="text-emerald-700 font-bold">● Active</span>
        </div>

      </div>
    </div>
  );
}
