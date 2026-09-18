'use client';

import dynamic from 'next/dynamic';

const DynamicOsmMapPickerInner = dynamic(() => import('./OsmMapPickerInner'), {
  ssr: false,
  loading: () => (
    <div className="flex flex-col items-center justify-center p-12 bg-surface rounded-2xl w-full max-w-4xl min-h-[400px] border border-outline-variant/40 shadow-2xl">
      <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
      <span className="text-sm font-label-mono-sm font-bold text-on-surface">Loading OpenStreetMap Canvas...</span>
      <span className="text-xs text-on-surface-variant mt-1">Connecting to OpenStreetMap geospatial grid</span>
    </div>
  ),
});

interface OsmMapPickerModalProps {
  isOpen: boolean;
  initialLat: number;
  initialLng: number;
  city: string;
  defaultSearchQuery?: string;
  onConfirm: (lat: number, lng: number) => void;
  onClose: () => void;
}

export default function OsmMapPickerModal({
  isOpen,
  initialLat,
  initialLng,
  city,
  defaultSearchQuery,
  onConfirm,
  onClose,
}: OsmMapPickerModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-4xl h-[90vh] max-h-[640px] flex items-center justify-center">
        <DynamicOsmMapPickerInner
          initialLat={initialLat}
          initialLng={initialLng}
          city={city}
          defaultSearchQuery={defaultSearchQuery}
          onConfirm={(lat, lng) => {
            onConfirm(lat, lng);
            onClose();
          }}
          onClose={onClose}
        />
      </div>
    </div>
  );
}
