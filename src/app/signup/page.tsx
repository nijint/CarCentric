'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

function SignupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signUpClient } = useAuth();
  
  useEffect(() => {
    const roleParam = searchParams.get('role');
    if (roleParam === 'inspector') {
      router.replace('/inspector/register');
    }
  }, [searchParams, router]);

  // Form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    const res = await signUpClient({
      email,
      password,
      name,
      phone,
      city,
    });

    if (res.success) {
      router.push('/dashboard');
    } else {
      setErrorMsg(res.error || 'Failed to create account. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl w-full flex flex-col gap-space-md">
      
      {/* Top Switcher Banner */}
      <div className="bg-surface-container-low p-2 rounded-xl border border-outline-variant/30 flex items-center justify-between text-xs font-label-mono-sm">
        <div className="flex items-center gap-2 text-primary font-bold px-2 py-1 bg-primary-container/40 rounded-lg">
          <span className="material-symbols-outlined text-[16px]">person_add</span>
          <span>New Buyer Account</span>
        </div>
        <Link
          href="/inspector/register"
          className="text-on-surface-variant hover:text-primary transition-colors flex items-center gap-1 font-semibold"
        >
          <span className="material-symbols-outlined text-[15px]">badge</span>
          <span>Apply as Field Inspector →</span>
        </Link>
      </div>

      {/* Main Card */}
      <div className="w-full bg-surface-container-lowest rounded-2xl border border-outline-variant/40 shadow-xl overflow-hidden p-space-xl flex flex-col gap-space-lg">
        <div className="flex flex-col gap-1 border-b border-outline-variant/20 pb-4">
          <span className="font-label-mono-sm text-xs font-bold text-primary uppercase tracking-widest">
            CREATE BUYER ACCOUNT
          </span>
          <h1 className="font-headline-md text-2xl font-bold text-on-surface">
            Forensic Protection for Used Car Buyers
          </h1>
          <p className="font-body-sm text-xs text-on-surface-variant">
            Create an account to book 210-point vehicle inspections, download forensic dossiers, and negotiate seller prices with confidence.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-300 rounded-lg text-rose-900 text-xs font-body-sm flex items-start gap-2">
            <span className="material-symbols-outlined text-[16px] text-rose-700 shrink-0 mt-0.5">error</span>
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSignup} className="flex flex-col gap-space-md">
          <div className="flex flex-col gap-1.5">
            <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
              Full Name *
            </label>
            <input
              type="text"
              required
              placeholder="Your Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-body-md text-sm text-on-surface focus:outline-none focus:border-primary"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                Email Address *
              </label>
              <input
                type="email"
                required
                placeholder="your.email@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-body-md text-sm text-on-surface focus:outline-none focus:border-primary"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                Password *
              </label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-body-md text-sm text-on-surface focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                Mobile Number (+91) *
              </label>
              <div className="flex items-center gap-2">
                <span className="px-3 py-2.5 bg-surface-container rounded-lg font-label-mono-md text-sm border border-outline-variant/30 text-on-surface font-bold">
                  +91
                </span>
                <input
                  type="tel"
                  required
                  placeholder="98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="flex-1 px-3 py-2.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-label-mono-md text-sm focus:outline-none focus:border-primary font-bold text-on-surface"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                Operating City *
              </label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-body-md text-sm text-on-surface focus:outline-none focus:border-primary"
              >
                <option value="Bengaluru">Bengaluru</option>
                <option value="Delhi NCR">Delhi NCR</option>
                <option value="Mumbai">Mumbai</option>
                <option value="Pune">Pune</option>
                <option value="Hyderabad">Hyderabad</option>
                <option value="Chennai">Chennai</option>
                <option value="Kochi">Kochi</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-primary-container text-on-primary-container font-headline-sm font-bold text-sm rounded-lg hover:bg-primary transition-colors shadow-md shadow-primary/20 flex items-center justify-center gap-2 mt-2 disabled:opacity-50"
          >
            {loading ? (
              <span>Creating Supabase Account...</span>
            ) : (
              <>
                <span>Create Buyer Account</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </>
            )}
          </button>
        </form>

        {/* Footer Navigation */}
        <div className="border-t border-outline-variant/30 pt-space-md flex flex-col items-center gap-2 text-center">
          <span className="font-body-sm text-xs text-on-surface-variant">
            Already have an account?{' '}
            <Link href="/login" className="font-bold text-primary underline">
              Sign in to your Buyer Portal
            </Link>
          </span>
        </div>
      </div>

    </div>
  );
}

export default function SignupPage() {
  return (
    <div className="w-full min-h-[calc(100vh-5rem)] bg-surface py-space-2xl px-gutter-desktop flex items-center justify-center">
      <Suspense fallback={<div className="font-label-mono-sm text-xs">Loading signup...</div>}>
        <SignupContent />
      </Suspense>
    </div>
  );
}
