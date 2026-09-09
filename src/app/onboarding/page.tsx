'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function OnboardingPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/inspector/register');
  }, [router]);

  return (
    <div className="w-full min-h-screen bg-surface flex items-center justify-center p-6 text-center">
      <div className="p-space-xl bg-surface-container-lowest rounded-2xl border border-outline-variant/30 flex flex-col items-center gap-3 shadow-md max-w-md">
        <span className="material-symbols-outlined text-primary text-[36px] animate-spin">sync</span>
        <h2 className="font-headline-sm text-base font-bold text-on-surface">
          Opening Inspector Application Portal...
        </h2>
        <p className="font-body-sm text-xs text-on-surface-variant">
          Redirecting you to the official Aadhaar e-KYC verification and technical document upload console.
        </p>
      </div>
    </div>
  );
}
