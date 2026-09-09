'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { createClient } from '@/lib/supabase/client';

interface DealerPreset {
  name: string;
  landmark: string;
  lat: number;
  lng: number;
}

const CITY_PRESETS: Record<string, { center: { lat: number; lng: number }; hubs: DealerPreset[] }> = {
  Bengaluru: {
    center: { lat: 12.9716, lng: 77.5946 },
    hubs: [
      { name: 'Spinny Park Hub, Yelahanka', landmark: 'Bellary Rd, Near Airport Toll', lat: 13.1007, lng: 77.5963 },
      { name: 'Cars24 Mega Hub, Koramangala', landmark: '80 Feet Rd, Near Sony World Signal', lat: 12.9352, lng: 77.6245 },
      { name: 'Indiranagar Pre-Owned Corridor', landmark: '100ft Rd, Opposite Metro Pillar 44', lat: 12.9784, lng: 77.6408 },
      { name: 'Whitefield Auto Zone', landmark: 'ITPL Main Rd, Near Hope Farm', lat: 12.9854, lng: 77.7312 },
    ],
  },
  Kochi: {
    center: { lat: 9.9816, lng: 76.2999 },
    hubs: [
      { name: 'Edappally Pre-Owned Auto Hub', landmark: 'Toll Junction, NH 66 Bypass', lat: 10.0261, lng: 76.3082 },
      { name: 'Kalamassery Automotive Strip', landmark: 'Near HMT Junction', lat: 10.0538, lng: 76.3235 },
      { name: 'Maradu Premium Car Yard', landmark: 'Kundanur Junction, NH 47', lat: 9.9329, lng: 76.3312 },
    ],
  },
  'Delhi NCR': {
    center: { lat: 28.6139, lng: 77.209 },
    hubs: [
      { name: 'Cars24 Mega Yard, Gurgaon', landmark: 'Sector 29, Leisure Valley Rd', lat: 28.4682, lng: 77.0632 },
      { name: 'Preet Vihar Pre-Owned Yard', landmark: 'Vikas Marg, East Delhi', lat: 28.6401, lng: 77.2915 },
      { name: 'Noida Sector 63 Auto Hub', landmark: 'Main Electronic City Rd', lat: 28.6256, lng: 77.3792 },
    ],
  },
  Mumbai: {
    center: { lat: 19.076, lng: 72.8777 },
    hubs: [
      { name: 'Bandra-Kurla Complex Yard', landmark: 'BKC Connector, Near Trade Centre', lat: 19.0657, lng: 72.8687 },
      { name: 'Navi Mumbai Vashi Auto Market', landmark: 'APMC Sector 19, Turbhe', lat: 19.0771, lng: 73.0033 },
      { name: 'Andheri West Link Road Dealers', landmark: 'New Link Rd, Oshiwara', lat: 19.1412, lng: 72.8332 },
    ],
  },
  Hyderabad: {
    center: { lat: 17.385, lng: 78.4867 },
    hubs: [
      { name: 'Madhapur HiTech Car Hub', landmark: 'Near Cyber Towers, Inorbit Mall Rd', lat: 17.4399, lng: 78.3908 },
      { name: 'Gachibowli Financial District Yard', landmark: 'ORR Junction', lat: 17.4401, lng: 78.3489 },
    ],
  },
  Chennai: {
    center: { lat: 13.0827, lng: 80.2707 },
    hubs: [
      { name: 'OMR Pre-Owned Hub, Perungudi', landmark: 'Old Mahabalipuram Rd, Tollgate', lat: 12.9654, lng: 80.2461 },
      { name: 'Anna Nagar Auto Strip', landmark: '2nd Avenue, Roundtana', lat: 13.085, lng: 80.2101 },
    ],
  },
  Pune: {
    center: { lat: 18.5204, lng: 73.8567 },
    hubs: [
      { name: 'Baner Auto Boulevard', landmark: 'Baner Rd, Near Pan Card Club Rd', lat: 18.559, lng: 73.7868 },
      { name: 'Viman Nagar Car Yard', landmark: 'Airport Rd, Near Phoenix Mall', lat: 18.5679, lng: 73.9143 },
    ],
  },
};

export default function BookPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [regNo, setRegNo] = useState('');
  const [makeModel, setMakeModel] = useState('');
  const [city, setCity] = useState('Bengaluru');

  // Location & Map State
  const [dealerName, setDealerName] = useState('Cars24 Mega Hub, Koramangala');
  const [landmark, setLandmark] = useState('80 Feet Rd, Near Sony World Signal');
  const [latitude, setLatitude] = useState(12.9352);
  const [longitude, setLongitude] = useState(77.6245);
  const [locatingGps, setLocatingGps] = useState(false);
  const [mapPinPos, setMapPinPos] = useState({ x: 55, y: 48 }); // Percentage on map canvas

  const [sellerPhone, setSellerPhone] = useState('');
  const [selectedTier, setSelectedTier] = useState<'standard' | 'pro' | 'luxury'>('pro');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const prices = {
    standard: 1499,
    pro: 2999,
    luxury: 5999,
  };

  // Update map pin coordinates when city changes
  useEffect(() => {
    const config = CITY_PRESETS[city] || CITY_PRESETS['Bengaluru'];
    if (config.hubs.length > 0) {
      const defaultHub = config.hubs[0];
      setDealerName(defaultHub.name);
      setLandmark(defaultHub.landmark);
      setLatitude(defaultHub.lat);
      setLongitude(defaultHub.lng);
      setMapPinPos({ x: 50, y: 50 });
    }
  }, [city]);

  // Handle clicking on map graphic to move pin
  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    const percentX = Math.max(5, Math.min(95, (clickX / rect.width) * 100));
    const percentY = Math.max(5, Math.min(95, (clickY / rect.height) * 100));

    setMapPinPos({ x: percentX, y: percentY });

    // Compute synthetic GPS offset around city center
    const base = CITY_PRESETS[city]?.center || { lat: 12.9716, lng: 77.5946 };
    const offsetLat = ((50 - percentY) / 100) * 0.08;
    const offsetLng = ((percentX - 50) / 100) * 0.08;

    const newLat = Number((base.lat + offsetLat).toFixed(4));
    const newLng = Number((base.lng + offsetLng).toFixed(4));

    setLatitude(newLat);
    setLongitude(newLng);
    setLandmark(`Custom Pinned Location (${newLat}°N, ${newLng}°E)`);
  };

  // Handle HTML5 Geolocation
  const handleLocateMe = () => {
    if (typeof window !== 'undefined' && 'geolocation' in navigator) {
      setLocatingGps(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = Number(pos.coords.latitude.toFixed(4));
          const lng = Number(pos.coords.longitude.toFixed(4));
          setLatitude(lat);
          setLongitude(lng);
          setLandmark(`Current Device GPS Coordinates (${lat}°N, ${lng}°E)`);
          setDealerName('Client / Seller On-Site Vehicle Location');
          setMapPinPos({ x: 50, y: 50 });
          setLocatingGps(false);
        },
        () => {
          setLocatingGps(false);
          alert('Could not retrieve device location. You can select a preset or tap the map directly.');
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    }
  };

  const handleSelectPreset = (hub: DealerPreset) => {
    setDealerName(hub.name);
    setLandmark(hub.landmark);
    setLatitude(hub.lat);
    setLongitude(hub.lng);

    // Compute approximate pin pos
    const base = CITY_PRESETS[city]?.center || { lat: 12.9716, lng: 77.5946 };
    const px = 50 + ((hub.lng - base.lng) / 0.08) * 50;
    const py = 50 - ((hub.lat - base.lat) / 0.08) * 50;
    setMapPinPos({
      x: Math.max(10, Math.min(90, px)),
      y: Math.max(10, Math.min(90, py)),
    });
  };

  const handleNextStep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 3) {
      setStep(step + 1);
    } else {
      if (!user) {
        setErrorMsg('Please sign in to complete your inspection booking.');
        return;
      }

      setSubmitting(true);
      setErrorMsg(null);

      try {
        const tierMap: Record<string, 'STANDARD' | 'PRO' | 'LUXURY'> = {
          standard: 'STANDARD',
          pro: 'PRO',
          luxury: 'LUXURY',
        };

        const locationPinString = `${dealerName} • ${landmark} • GPS: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;

        // 1. Submit through backend automated dispatch engine
        const res = await fetch('/api/orders/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clientId: user.id,
            vehicleName: makeModel || 'Vehicle Inspection',
            regNo: regNo || 'KA 01 XX 0000',
            city,
            locationPin: locationPinString,
            dealerName,
            landmark,
            latitude,
            longitude,
            sellerPhone: sellerPhone || '9876543210',
            tier: tierMap[selectedTier] || 'PRO',
            price: prices[selectedTier] || 2999,
          }),
        });

        const json = await res.json();

        if (!res.ok || !json.success) {
          // Fallback to direct client insert if API endpoint is unavailable
          const supabase = createClient();
          const cityCode = city.substring(0, 3).toUpperCase();
          const orderNo = `CC-${cityCode}-${Math.floor(1000 + Math.random() * 9000)}`;

          const { error: directErr } = await supabase.from('inspection_orders').insert({
            order_no: orderNo,
            client_id: user.id,
            vehicle_name: makeModel || 'Vehicle Inspection',
            reg_no: regNo || 'KA 01 XX 0000',
            city,
            location_pin: locationPinString,
            seller_phone: sellerPhone || '9876543210',
            tier: tierMap[selectedTier] || 'PRO',
            price: prices[selectedTier] || 2999,
            status: 'BOOKED',
          });

          if (directErr) {
            setErrorMsg(directErr.message);
            setSubmitting(false);
            return;
          }
        }

        router.push('/dashboard?booked=true');
      } catch (err: any) {
        setErrorMsg(err?.message || 'Failed to submit inspection order.');
        setSubmitting(false);
      }
    }
  };

  const currentPresets = CITY_PRESETS[city]?.hubs || CITY_PRESETS['Bengaluru'].hubs;

  return (
    <div className="w-full min-h-screen bg-surface py-space-2xl px-gutter-desktop">
      <div className="max-w-4xl mx-auto flex flex-col gap-space-lg">
        {/* Top Progress Tracker */}
        <div className="flex flex-col gap-space-xs">
          <div className="flex items-center justify-between text-xs font-label-mono-sm text-on-surface-variant">
            <span className="font-bold text-primary">FIELD AUDIT DISPATCH ENGINE</span>
            <span>STEP {step} OF 3</span>
          </div>
          <div className="w-full h-2 bg-surface-container-high rounded-full overflow-hidden flex">
            <div
              className="h-full bg-primary transition-all duration-300"
              style={{ width: `${(step / 3) * 100}%` }}
            ></div>
          </div>
        </div>

        {/* Main Card */}
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 shadow-xl p-space-xl flex flex-col gap-space-lg">
          
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-300 rounded-lg text-rose-900 text-xs font-body-sm flex items-start justify-between gap-2">
              <span>{errorMsg}</span>
              {!user && (
                <Link href="/login" className="font-bold underline text-rose-950 whitespace-nowrap">
                  Sign In Now →
                </Link>
              )}
            </div>
          )}

          {/* ========================================================================= */}
          {/* STEP 1: TARGET VEHICLE DETAILS */}
          {/* ========================================================================= */}
          {step === 1 && (
            <form onSubmit={handleNextStep} className="flex flex-col gap-space-lg">
              <div className="flex flex-col gap-1 border-b border-outline-variant/30 pb-space-sm">
                <span className="font-label-mono-sm text-xs font-bold text-primary uppercase tracking-widest">
                  STEP 1: TARGET VEHICLE DETAILS
                </span>
                <h1 className="font-headline-md text-2xl font-bold text-on-surface">
                  Which car do you want inspected?
                </h1>
                <p className="font-body-sm text-xs text-on-surface-variant">
                  We need the vehicle model and registration to match OBD diagnostic protocols and calibrate ultrasonic micrometer tolerance specs.
                </p>
              </div>

              <div className="flex flex-col gap-space-md">
                <div className="flex flex-col gap-1.5">
                  <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                    Vehicle Registration Number *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. KA 03 MX 4410 or KL 59 S 2283"
                    value={regNo}
                    onChange={(e) => setRegNo(e.target.value.toUpperCase())}
                    className="px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-mono text-sm font-bold text-on-surface focus:outline-none focus:border-primary uppercase"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                    Make, Model &amp; Variant *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2021 Hyundai Creta 1.4 SX Turbo DCT or Ford Endeavour 3.2 4x4"
                    value={makeModel}
                    onChange={(e) => setMakeModel(e.target.value)}
                    className="px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-body-md text-sm text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-space-md">
                <button
                  type="submit"
                  className="px-space-xl py-3 bg-primary-container text-on-primary-container font-headline-sm font-bold text-sm rounded-lg hover:bg-primary transition-colors flex items-center gap-2 shadow-md shadow-primary/20"
                >
                  <span>Continue to Map &amp; Dealer Location</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </button>
              </div>
            </form>
          )}

          {/* ========================================================================= */}
          {/* STEP 2: INTERACTIVE MAP PINPOINT & DEALER LOCATION */}
          {/* ========================================================================= */}
          {step === 2 && (
            <form onSubmit={handleNextStep} className="flex flex-col gap-space-lg">
              <div className="flex flex-col gap-1 border-b border-outline-variant/30 pb-space-sm">
                <span className="font-label-mono-sm text-xs font-bold text-primary uppercase tracking-widest">
                  STEP 2: VEHICLE &amp; DEALER LOCATION PINPOINT
                </span>
                <h1 className="font-headline-md text-2xl font-bold text-on-surface">
                  Where is the car located?
                </h1>
                <p className="font-body-sm text-xs text-on-surface-variant">
                  Pinpoint the exact pre-owned dealership yard or seller address on the map. Our mobile technician will navigate directly to this spot.
                </p>
              </div>

              <div className="flex flex-col gap-space-md">
                {/* Metro City Selector */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                    Inspection Metro / City *
                  </label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-body-md text-sm text-on-surface focus:outline-none focus:border-primary"
                  >
                    <option value="Bengaluru">Bengaluru</option>
                    <option value="Kochi">Kochi</option>
                    <option value="Delhi NCR">Delhi NCR</option>
                    <option value="Mumbai">Mumbai</option>
                    <option value="Hyderabad">Hyderabad</option>
                    <option value="Chennai">Chennai</option>
                    <option value="Pune">Pune</option>
                  </select>
                </div>

                {/* Interactive Map Canvas Section */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="font-label-mono-sm text-xs text-on-surface uppercase font-bold flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-primary text-[18px]">pin_drop</span>
                      <span>Interactive GPS Map Pinpoint</span>
                    </span>
                    <button
                      type="button"
                      onClick={handleLocateMe}
                      disabled={locatingGps}
                      className="text-xs font-label-mono-sm font-bold text-primary hover:text-primary-container flex items-center gap-1 bg-surface-container px-2.5 py-1 rounded-md border border-outline-variant/30"
                    >
                      <span className="material-symbols-outlined text-[15px]">my_location</span>
                      <span>{locatingGps ? 'Locating...' : 'Use My GPS Location'}</span>
                    </button>
                  </div>

                  {/* Interactive Visual Map Container */}
                  <div
                    onClick={handleMapClick}
                    className="relative w-full h-64 bg-slate-900 rounded-2xl overflow-hidden border border-outline-variant/50 shadow-inner cursor-crosshair select-none group"
                    title="Click anywhere on the map to drop the inspection pin"
                  >
                    {/* Simulated Map Grids and Road Network */}
                    <div className="absolute inset-0 opacity-30 pointer-events-none bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:16px_16px]"></div>
                    
                    {/* Road Network Overlays */}
                    <svg className="absolute inset-0 w-full h-full opacity-40 pointer-events-none" xmlns="http://www.w3.org/2000/svg">
                      <line x1="0" y1="50%" x2="100%" y2="50%" stroke="#64748b" strokeWidth="6" />
                      <line x1="0" y1="50%" x2="100%" y2="50%" stroke="#fbbf24" strokeWidth="2" strokeDasharray="10,10" />
                      <line x1="50%" y1="0" x2="50%" y2="100%" stroke="#64748b" strokeWidth="5" />
                      <line x1="20%" y1="0" x2="80%" y2="100%" stroke="#475569" strokeWidth="3" />
                      <line x1="10%" y1="80%" x2="90%" y2="20%" stroke="#475569" strokeWidth="3" />
                      <circle cx="50%" cy="50%" r="40" fill="none" stroke="#38bdf8" strokeWidth="1" strokeDasharray="4,4" />
                    </svg>

                    {/* City Landmark Labels */}
                    <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-xs text-white px-2.5 py-1 rounded-md font-label-mono-sm text-[10px] flex items-center gap-1.5 border border-white/10">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                      <span>CARCENTRIC ACTIVE SECTOR: {city.toUpperCase()}</span>
                    </div>

                    <div className="absolute bottom-3 right-3 bg-black/70 backdrop-blur-xs text-white px-2.5 py-1 rounded-md font-mono text-[11px] border border-white/10">
                      GPS: {latitude.toFixed(4)}° N, {longitude.toFixed(4)}° E
                    </div>

                    {/* Interactive Marker Drop */}
                    <div
                      className="absolute transform -translate-x-1/2 -translate-y-full transition-all duration-200 pointer-events-none"
                      style={{ left: `${mapPinPos.x}%`, top: `${mapPinPos.y}%` }}
                    >
                      <div className="flex flex-col items-center">
                        <div className="px-2.5 py-1 bg-primary text-on-primary text-[10px] font-bold font-label-mono-sm rounded-lg shadow-lg whitespace-nowrap mb-1 flex items-center gap-1 animate-bounce">
                          <span className="material-symbols-outlined text-[14px]">directions_car</span>
                          <span>Car Location Pinned</span>
                        </div>
                        <div className="relative">
                          <span className="material-symbols-outlined text-rose-500 text-4xl drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)]">
                            location_on
                          </span>
                          <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-white"></span>
                        </div>
                      </div>
                    </div>

                    <div className="absolute bottom-3 left-3 text-[11px] text-white/70 font-label-mono-sm hidden sm:block">
                      Tap anywhere on map grid to reposition pin
                    </div>
                  </div>
                </div>

                {/* Quick Dealer Hub Presets */}
                <div className="flex flex-col gap-1.5">
                  <span className="font-label-mono-sm text-[11px] text-on-surface-variant font-bold uppercase">
                    Select Popular Pre-Owned Hub / Dealership Preset:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {currentPresets.map((hub, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectPreset(hub)}
                        className={`p-2.5 rounded-xl border text-left flex flex-col gap-0.5 transition-all text-xs ${
                          dealerName === hub.name
                            ? 'bg-primary/10 border-primary text-on-surface shadow-xs font-bold'
                            : 'bg-surface-container-low border-outline-variant/30 text-on-surface-variant hover:bg-surface-container'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <strong className="text-on-surface font-semibold truncate">{hub.name}</strong>
                          {dealerName === hub.name && (
                            <span className="material-symbols-outlined text-primary text-[16px]">check_circle</span>
                          )}
                        </div>
                        <span className="text-[11px] text-on-surface-variant truncate">{hub.landmark}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Specific Dealer Name & Address Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                      Dealer / Yard / Private Seller Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Spinny Hub, Cars24 Yard, or Private Seller"
                      value={dealerName}
                      onChange={(e) => setDealerName(e.target.value)}
                      className="px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-body-md text-sm text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                      Address Landmark &amp; Street *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 100ft Rd, near Metro Pillar 42"
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                      className="px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-body-md text-sm text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                    Seller / Dealership Contact Number (+91) *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="98765 43210"
                    value={sellerPhone}
                    onChange={(e) => setSellerPhone(e.target.value)}
                    className="px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-mono text-sm text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>

                {/* Automated Local Dispatch Indicator */}
                <div className="p-3 bg-primary/5 border border-primary/20 rounded-xl flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]">near_me</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-on-surface font-headline-sm flex items-center gap-1.5">
                      <span>Automated Same-Location Dispatch</span>
                      <span className="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold">ACTIVE</span>
                    </span>
                    <span className="text-[11px] text-on-surface-variant font-body-sm">
                      Our dispatch engine will pair your inspection with a certified technician based in <strong className="text-primary font-bold">{city}</strong> who will navigate directly to this pinned location via Google Maps.
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-space-md">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-space-lg py-3 bg-surface-container text-on-surface font-bold text-sm rounded-lg hover:bg-surface-container-high transition-colors"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="px-space-xl py-3 bg-primary-container text-on-primary-container font-headline-sm font-bold text-sm rounded-lg hover:bg-primary transition-colors flex items-center gap-2 shadow-md shadow-primary/20"
                >
                  <span>Select Diagnostic Scope</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </button>
              </div>
            </form>
          )}

          {/* ========================================================================= */}
          {/* STEP 3: PACKAGE SELECTION & CONFIRMATION */}
          {/* ========================================================================= */}
          {step === 3 && (
            <form onSubmit={handleNextStep} className="flex flex-col gap-space-lg">
              <div className="flex flex-col gap-1 border-b border-outline-variant/30 pb-space-sm">
                <span className="font-label-mono-sm text-xs font-bold text-primary uppercase tracking-widest">
                  STEP 3: PACKAGE SELECTION &amp; DISPATCH
                </span>
                <h1 className="font-headline-md text-2xl font-bold text-on-surface">
                  Select Diagnostic Scope
                </h1>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-space-sm">
                {[
                  { id: 'standard', name: 'Standard Audit', price: 1499, tag: '210 Checkpoints' },
                  { id: 'pro', name: 'Diagnostic Pro', price: 2999, tag: 'Deep ECU + Lift Audit' },
                  { id: 'luxury', name: 'Luxury Import', price: 5999, tag: 'Master Tech Lead' },
                ].map((tier) => (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setSelectedTier(tier.id as any)}
                    className={`p-space-md rounded-xl border text-left flex flex-col justify-between gap-2 transition-all ${
                      selectedTier === tier.id
                        ? 'border-2 border-primary bg-primary-fixed/20 shadow-md'
                        : 'border-outline-variant/40 bg-surface-container-low hover:border-outline'
                    }`}
                  >
                    <span className="font-label-mono-sm text-[10px] text-primary font-bold uppercase">
                      {tier.tag}
                    </span>
                    <h3 className="font-headline-sm text-base font-bold text-on-surface">{tier.name}</h3>
                    <span className="font-label-mono-lg text-2xl font-bold text-on-surface">
                      ₹{tier.price.toLocaleString()}
                    </span>
                  </button>
                ))}
              </div>

              {/* Order Summary Box */}
              <div className="bg-surface-container-low p-space-md rounded-xl border border-outline-variant/30 flex flex-col gap-2">
                <div className="flex justify-between font-body-sm text-xs text-on-surface">
                  <span>Target Vehicle:</span>
                  <strong className="font-label-mono-sm">{makeModel} ({regNo})</strong>
                </div>
                <div className="flex justify-between font-body-sm text-xs text-on-surface">
                  <span>Pinned Dealer / Location:</span>
                  <strong className="font-body-sm">{dealerName}, {landmark} ({city})</strong>
                </div>
                <div className="flex justify-between font-body-sm text-xs text-on-surface">
                  <span>GPS Coordinates:</span>
                  <strong className="font-mono text-primary font-bold">{latitude.toFixed(4)}° N, {longitude.toFixed(4)}° E</strong>
                </div>
                <div className="flex justify-between font-body-sm text-xs text-on-surface border-t border-outline-variant/30 pt-2 font-bold text-sm">
                  <span>Inspection Fee (Settled at Unlock / Cash):</span>
                  <span className="font-label-mono-lg text-xl text-primary font-bold">
                    ₹{prices[selectedTier].toLocaleString()}
                  </span>
                </div>
              </div>

              {!user && (
                <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl flex items-center justify-between text-xs">
                  <span className="text-amber-950 font-medium">
                    You are not signed in. Please sign in to link this order to your account.
                  </span>
                  <Link href="/login" className="px-3 py-1 bg-amber-800 text-white font-bold rounded hover:bg-amber-900">
                    Sign In
                  </Link>
                </div>
              )}

              <div className="flex items-center justify-between pt-space-md">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-space-lg py-3 bg-surface-container text-on-surface font-bold text-sm rounded-lg hover:bg-surface-container-high transition-colors"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-space-xl py-3.5 bg-primary-container text-on-primary-container font-headline-sm font-bold text-base rounded-lg hover:bg-primary transition-colors flex items-center gap-2 shadow-lg shadow-primary/30 disabled:opacity-50"
                >
                  {submitting ? (
                    <span>Confirming Order &amp; Dispatching Specialist...</span>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[20px]">task_alt</span>
                      <span>Confirm Dispatch &amp; Route Technician</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
