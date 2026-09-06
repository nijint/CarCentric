'use client';

import { useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import SampleReportPage from '@/app/sample-report/page';

function ReportRedirectOrSample() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const id = searchParams.get('id');

  useEffect(() => {
    if (id) {
      router.replace(`/dossier?id=${encodeURIComponent(id)}`);
    }
  }, [id, router]);

  if (id) {
    return (
      <div className="w-full min-h-screen flex flex-col items-center justify-center gap-3">
        <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
        <span className="font-label-mono-sm text-xs text-on-surface-variant">
          Redirecting to your vehicle dossier...
        </span>
      </div>
    );
  }

  return <SampleReportPage />;
}

export default function ReportPage() {
  return (
    <Suspense fallback={
      <div className="w-full min-h-screen flex items-center justify-center font-label-mono-sm text-xs">
        Loading sample report...
      </div>
    }>
      <ReportRedirectOrSample />
    </Suspense>
  );
}
