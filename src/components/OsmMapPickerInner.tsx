'use client';

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';

interface OsmMapPickerInnerProps {
  initialLat: number;
  initialLng: number;
  city: string;
  defaultSearchQuery?: string;
  onConfirm: (lat: number, lng: number) => void;
  onClose: () => void;
}

export default function OsmMapPickerInner({
  initialLat,
  initialLng,
  city,
  defaultSearchQuery,
  onConfirm,
  onClose,
}: OsmMapPickerInnerProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: initialLat,
    lng: initialLng,
  });
  const [searchQuery, setSearchQuery] = useState(defaultSearchQuery || '');
  const [searching, setSearching] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);
  const [searchNotice, setSearchNotice] = useState<string | null>(null);

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Custom branded SVG pin icon
    const customIcon = L.divIcon({
      className: 'osm-custom-pin-container',
      html: `
        <div style="position: relative; display: flex; flex-direction: column; align-items: center; transform: translate(-50%, -100%); cursor: grab;">
          <div style="background: #904d00; color: #ffffff; padding: 2px 8px; border-radius: 6px; font-size: 11px; font-weight: 700; font-family: monospace; white-space: nowrap; box-shadow: 0 4px 10px rgba(0,0,0,0.35); margin-bottom: 2px; border: 1px solid rgba(255,255,255,0.2);">
            🚗 Car Location Pin
          </div>
          <svg width="38" height="38" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 4px 6px rgba(0,0,0,0.5));">
            <path d="M12 2C8.13 2 5 5.13 5 9C5 14.25 12 22 12 22C12 22 19 14.25 19 9C19 5.13 15.87 2 12 2Z" fill="#b85d19"/>
            <path d="M12 2C8.13 2 5 5.13 5 9C5 14.25 12 22 12 22C12 22 19 14.25 19 9C19 5.13 15.87 2 12 2Z" stroke="#ffffff" stroke-width="1.5"/>
            <circle cx="12" cy="9" r="3.5" fill="#ffffff"/>
          </svg>
        </div>
      `,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });

    const map = L.map(mapContainerRef.current, {
      center: [initialLat, initialLng],
      zoom: 15,
      zoomControl: false,
    });

    mapInstanceRef.current = map;

    // Add zoom controls to top right
    L.control.zoom({ position: 'topright' }).addTo(map);

    // Standard OpenStreetMap Tiles
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
    }).addTo(map);

    // Marker
    const marker = L.marker([initialLat, initialLng], {
      icon: customIcon,
      draggable: true,
    }).addTo(map);
    markerRef.current = marker;

    // Drag event
    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      const roundedLat = Number(pos.lat.toFixed(5));
      const roundedLng = Number(pos.lng.toFixed(5));
      setCoords({ lat: roundedLat, lng: roundedLng });
    });

    // Map click event to reposition marker
    map.on('click', (e: L.LeafletMouseEvent) => {
      const roundedLat = Number(e.latlng.lat.toFixed(5));
      const roundedLng = Number(e.latlng.lng.toFixed(5));
      marker.setLatLng([roundedLat, roundedLng]);
      setCoords({ lat: roundedLat, lng: roundedLng });
    });

    // Invalidate map size after rendering inside modal
    setTimeout(() => {
      map.invalidateSize();
    }, 200);

    return () => {
      map.remove();
    };
  }, [initialLat, initialLng]);

  // Search Address or PIN code via OpenStreetMap Nominatim
  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = searchQuery.trim();
    if (!query) return;

    setSearching(true);
    setSearchNotice(null);

    try {
      // Include city in search if not already included for better local accuracy
      const fullQuery = query.toLowerCase().includes(city.toLowerCase()) ? query : `${query}, ${city}, India`;
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(fullQuery)}&limit=1`;

      const res = await fetch(url, {
        headers: {
          Accept: 'application/json',
        },
      });

      if (!res.ok) throw new Error('Search failed');

      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        const result = data[0];
        const newLat = Number(parseFloat(result.lat).toFixed(5));
        const newLng = Number(parseFloat(result.lon).toFixed(5));

        setCoords({ lat: newLat, lng: newLng });

        if (mapInstanceRef.current && markerRef.current) {
          mapInstanceRef.current.flyTo([newLat, newLng], 16, { duration: 1.2 });
          markerRef.current.setLatLng([newLat, newLng]);
        }
        setSearchNotice(`Found: ${result.display_name.slice(0, 80)}...`);
      } else {
        setSearchNotice('No matching location found. Try searching with landmark or 6-digit PIN code.');
      }
    } catch {
      setSearchNotice('Could not reach search service. You can pan and tap directly on the map.');
    } finally {
      setSearching(false);
    }
  };

  // Device Geolocation (Locate Me)
  const handleLocateMe = () => {
    if (typeof window !== 'undefined' && 'geolocation' in navigator) {
      setLocatingGps(true);
      setSearchNotice(null);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = Number(pos.coords.latitude.toFixed(5));
          const lng = Number(pos.coords.longitude.toFixed(5));
          setCoords({ lat, lng });

          if (mapInstanceRef.current && markerRef.current) {
            mapInstanceRef.current.flyTo([lat, lng], 17, { duration: 1.2 });
            markerRef.current.setLatLng([lat, lng]);
          }
          setLocatingGps(false);
          setSearchNotice('Centered on your current GPS location.');
        },
        () => {
          setLocatingGps(false);
          setSearchNotice('GPS access denied or unavailable. Tap on the map directly.');
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    }
  };

  return (
    <div className="flex flex-col h-full w-full max-w-4xl bg-surface rounded-2xl overflow-hidden shadow-2xl border border-outline-variant/50">
      {/* Header */}
      <div className="p-4 bg-surface-container border-b border-outline-variant/30 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-[20px]">pin_drop</span>
          </div>
          <div>
            <h3 className="font-headline-sm text-base font-bold text-on-surface flex items-center gap-2">
              <span>Pin Exact Location on OpenStreetMap</span>
              <span className="px-1.5 py-0.5 rounded bg-surface-container-highest text-on-surface-variant text-[10px] font-mono">
                OSM.ORG
              </span>
            </h3>
            <p className="text-xs text-on-surface-variant">
              Tap anywhere on the map or drag the pin to mark the car yard or parking spot.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-8 h-8 rounded-lg hover:bg-surface-container-high text-on-surface-variant flex items-center justify-center transition-colors"
          title="Close map"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>
      </div>

      {/* Search & Action Bar */}
      <div className="p-3 bg-surface-container-low border-b border-outline-variant/30 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <form onSubmit={handleSearch} className="flex-1 flex items-center gap-2">
          <div className="relative flex-1">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">
              search
            </span>
            <input
              type="text"
              placeholder={`Search street, landmark, or 6-digit PIN code in ${city}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-surface-container-lowest border border-outline-variant/50 rounded-lg text-xs font-body-md text-on-surface focus:outline-none focus:border-primary"
            />
          </div>
          <button
            type="submit"
            disabled={searching || !searchQuery.trim()}
            className="px-3 py-2 bg-primary text-on-primary text-xs font-bold rounded-lg hover:bg-primary/90 disabled:opacity-50 transition-colors flex items-center gap-1 shrink-0"
          >
            <span>{searching ? 'Finding...' : 'Locate'}</span>
          </button>
        </form>

        <button
          type="button"
          onClick={handleLocateMe}
          disabled={locatingGps}
          className="px-3 py-2 bg-surface-container hover:bg-surface-container-high text-primary text-xs font-bold rounded-lg border border-outline-variant/40 flex items-center justify-center gap-1 shrink-0 transition-colors"
        >
          <span className="material-symbols-outlined text-[16px]">my_location</span>
          <span>{locatingGps ? 'Locating...' : 'My GPS'}</span>
        </button>
      </div>

      {/* Search notice / feedback */}
      {searchNotice && (
        <div className="px-4 py-1.5 bg-primary/10 text-primary text-[11px] font-mono border-b border-primary/20 flex items-center gap-1.5">
          <span className="material-symbols-outlined text-[14px]">info</span>
          <span className="truncate">{searchNotice}</span>
        </div>
      )}

      {/* Real OpenStreetMap Container */}
      <div className="relative flex-1 min-h-[360px] w-full bg-slate-100">
        <div ref={mapContainerRef} className="absolute inset-0 w-full h-full z-0" />

        {/* Live Coordinates Badge */}
        <div className="absolute bottom-3 left-3 z-[1000] bg-black/75 backdrop-blur-xs text-white px-3 py-1.5 rounded-lg font-mono text-xs shadow-md border border-white/10 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span>
            GPS: {coords.lat.toFixed(5)}° N, {coords.lng.toFixed(5)}° E
          </span>
        </div>
      </div>

      {/* Footer Controls */}
      <div className="p-3.5 bg-surface-container border-t border-outline-variant/30 flex items-center justify-between gap-3">
        <div className="text-xs text-on-surface-variant hidden sm:block">
          <span className="font-semibold text-on-surface">Tip:</span> You can zoom in and drag the pin to the exact spot.
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-semibold text-xs rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(coords.lat, coords.lng)}
            className="px-5 py-2 bg-primary text-on-primary font-bold text-xs rounded-lg hover:bg-primary/90 flex items-center gap-1.5 shadow-md shadow-primary/25 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">check</span>
            <span>Confirm Pinned Spot</span>
          </button>
        </div>
      </div>
    </div>
  );
}
