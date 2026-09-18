'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { createClient } from '@/lib/supabase/client';
import OsmMapPickerModal from '@/components/OsmMapPickerModal';

interface DealerPreset {
  name: string;
  street: string;
  landmark: string;
  pincode: string;
  lat: number;
  lng: number;
}

const CITY_PRESETS: Record<string, { center: { lat: number; lng: number }; hubs: DealerPreset[] }> = {
  Bengaluru: {
    center: { lat: 12.9716, lng: 77.5946 },
    hubs: [
      { name: 'Spinny Park Hub, Yelahanka', street: 'Bellary Rd, Near Airport Toll', landmark: 'Near Airport Toll Plaza', pincode: '560064', lat: 13.1007, lng: 77.5963 },
      { name: 'Cars24 Mega Hub, Koramangala', street: '80 Feet Rd, 4th Block', landmark: 'Near Sony World Signal', pincode: '560034', lat: 12.9352, lng: 77.6245 },
      { name: 'Indiranagar Pre-Owned Corridor', street: '100ft Rd', landmark: 'Opposite Metro Pillar 44', pincode: '560038', lat: 12.9784, lng: 77.6408 },
      { name: 'Whitefield Auto Zone', street: 'ITPL Main Rd', landmark: 'Near Hope Farm Circle', pincode: '560066', lat: 12.9854, lng: 77.7312 },
    ],
  },
  Kochi: {
    center: { lat: 9.9816, lng: 76.2999 },
    hubs: [
      { name: 'Edappally Pre-Owned Auto Hub', street: 'Toll Junction, NH 66 Bypass', landmark: 'Near Lulu Mall Exit', pincode: '682024', lat: 10.0261, lng: 76.3082 },
      { name: 'Kalamassery Automotive Strip', street: 'HMT Road, Premier Junction', landmark: 'Near HMT Junction', pincode: '682033', lat: 10.0538, lng: 76.3235 },
      { name: 'Maradu Premium Car Yard', street: 'NH 47, Kundanur Junction', landmark: 'Near Le Meridien', pincode: '682304', lat: 9.9329, lng: 76.3312 },
    ],
  },
  'Delhi NCR': {
    center: { lat: 28.6139, lng: 77.209 },
    hubs: [
      { name: 'Cars24 Mega Yard, Gurgaon', street: 'Sector 29, Leisure Valley Rd', landmark: 'Near IFFCO Chowk Metro', pincode: '122002', lat: 28.4682, lng: 77.0632 },
      { name: 'Preet Vihar Pre-Owned Yard', street: 'Vikas Marg, East Delhi', landmark: 'Near Preet Vihar Metro', pincode: '110092', lat: 28.6401, lng: 77.2915 },
      { name: 'Noida Sector 63 Auto Hub', street: 'Main Electronic City Rd', landmark: 'Near Fortis Hospital', pincode: '201301', lat: 28.6256, lng: 77.3792 },
    ],
  },
  Mumbai: {
    center: { lat: 19.076, lng: 72.8777 },
    hubs: [
      { name: 'Bandra-Kurla Complex Yard', street: 'BKC Connector, G Block', landmark: 'Near Trade Centre', pincode: '400051', lat: 19.0657, lng: 72.8687 },
      { name: 'Navi Mumbai Vashi Auto Market', street: 'APMC Sector 19, Turbhe', landmark: 'Near Turbhe Railway Station', pincode: '400703', lat: 19.0771, lng: 73.0033 },
      { name: 'Andheri West Link Road Dealers', street: 'New Link Rd, Oshiwara', landmark: 'Near Mega Mall', pincode: '400053', lat: 19.1412, lng: 72.8332 },
    ],
  },
  Hyderabad: {
    center: { lat: 17.385, lng: 78.4867 },
    hubs: [
      { name: 'Madhapur HiTech Car Hub', street: 'Inorbit Mall Rd, Mindspace', landmark: 'Near Cyber Towers', pincode: '500081', lat: 17.4399, lng: 78.3908 },
      { name: 'Gachibowli Financial District Yard', street: 'ORR Service Rd', landmark: 'Near Wipro Circle', pincode: '500032', lat: 17.4401, lng: 78.3489 },
    ],
  },
  Chennai: {
    center: { lat: 13.0827, lng: 80.2707 },
    hubs: [
      { name: 'OMR Pre-Owned Hub, Perungudi', street: 'Old Mahabalipuram Rd', landmark: 'Near Perungudi Tollgate', pincode: '600096', lat: 12.9654, lng: 80.2461 },
      { name: 'Anna Nagar Auto Strip', street: '2nd Avenue, Roundtana', landmark: 'Near Anna Nagar Tower', pincode: '600040', lat: 13.085, lng: 80.2101 },
    ],
  },
  Pune: {
    center: { lat: 18.5204, lng: 73.8567 },
    hubs: [
      { name: 'Baner Auto Boulevard', street: 'Baner Rd', landmark: 'Near Pan Card Club Rd', pincode: '411045', lat: 18.559, lng: 73.7868 },
      { name: 'Viman Nagar Car Yard', street: 'Airport Rd', landmark: 'Near Phoenix Marketcity', pincode: '411014', lat: 18.5679, lng: 73.9143 },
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

  // Mandatory Direct Address Fields (unselected by default)
  const [streetAddress, setStreetAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [pincode, setPincode] = useState('');
  const [dealerName, setDealerName] = useState('');
  const [sellerPhone, setSellerPhone] = useState('');
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);

  // Optional Map Pinning State (OpenStreetMap) - unpinned by default
  const [hasPinnedLocation, setHasPinnedLocation] = useState(false);
  const [latitude, setLatitude] = useState(12.9716);
  const [longitude, setLongitude] = useState(77.5946);
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);

  const [selectedTier, setSelectedTier] = useState<'standard' | 'pro' | 'luxury'>('pro');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const prices = {
    standard: 1499,
    pro: 2999,
    luxury: 5999,
  };

  // Update default coordinates when city changes without auto-selecting any preset
  useEffect(() => {
    const config = CITY_PRESETS[city] || CITY_PRESETS['Bengaluru'];
    setLatitude(config.center.lat);
    setLongitude(config.center.lng);
    setSelectedPreset(null);
    setHasPinnedLocation(false);
  }, [city]);

  const handleSelectPreset = (hub: DealerPreset) => {
    if (selectedPreset === hub.name) {
      // Toggle off if already selected
      setSelectedPreset(null);
      setDealerName('');
      setStreetAddress('');
      setLandmark('');
      setPincode('');
      setHasPinnedLocation(false);
    } else {
      setSelectedPreset(hub.name);
      setDealerName(hub.name);
      setStreetAddress(hub.street);
      setLandmark(hub.landmark);
      setPincode(hub.pincode);
      setLatitude(hub.lat);
      setLongitude(hub.lng);
      setHasPinnedLocation(true);
    }
    setErrorMsg(null);
  };

  const handleOpenMapWithAddress = () => {
    setIsMapModalOpen(true);
  };

  const handleRemovePin = () => {
    setHasPinnedLocation(false);
    setSelectedPreset(null);
  };

  const handleNextStep = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (step === 1) {
      if (!regNo.trim() || !makeModel.trim()) {
        setErrorMsg('Please enter vehicle registration number and make/model.');
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      // Validate mandatory address fields
      if (!streetAddress.trim()) {
        setErrorMsg('Street address / yard location is mandatory.');
        return;
      }
      if (!landmark.trim()) {
        setErrorMsg('Landmark is mandatory.');
        return;
      }
      if (!pincode.trim() || !/^[1-9][0-9]{5}$/.test(pincode.trim())) {
        setErrorMsg('Please enter a valid 6-digit postal PIN code (e.g. 560034 or 682024).');
        return;
      }
      if (!sellerPhone.trim()) {
        setErrorMsg('Seller or dealership contact number is mandatory.');
        return;
      }
      setStep(3);
      return;
    }

    // STEP 3: SUBMIT BOOKING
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

      const locationParts = [
        dealerName ? `Dealer: ${dealerName}` : null,
        streetAddress,
        landmark ? `Landmark: ${landmark}` : null,
        `${city} - ${pincode}`,
        hasPinnedLocation ? `GPS: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}` : null,
      ].filter(Boolean);

      const locationPinString = locationParts.join(' • ');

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
          streetAddress,
          landmark,
          pincode,
          hasPinnedLocation,
          latitude: hasPinnedLocation ? latitude : null,
          longitude: hasPinnedLocation ? longitude : null,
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
          inspector_id: null,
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
  };

  const currentPresets = CITY_PRESETS[city]?.hubs || CITY_PRESETS['Bengaluru'].hubs;

  return (
    <div className="w-full min-h-screen bg-surface py-space-2xl px-gutter-desktop">
      <div className="max-w-4xl mx-auto flex flex-col gap-space-lg">
        {/* Top Progress Tracker */}
        <div className="flex items-center justify-between border-b border-outline-variant/30 pb-space-md">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-primary-container text-on-primary-container text-xs font-bold flex items-center justify-center font-mono">
              1
            </span>
            <span className={`text-xs font-bold ${step >= 1 ? 'text-on-surface' : 'text-on-surface-variant'}`}>
              Vehicle
            </span>
          </div>
          <div className="w-12 h-px bg-outline-variant/40" />
          <div className="flex items-center gap-2">
            <span
              className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center font-mono ${
                step >= 2
                  ? 'bg-primary-container text-on-primary-container'
                  : 'bg-surface-container-high text-on-surface-variant'
              }`}
            >
              2
            </span>
            <span className={`text-xs font-bold ${step >= 2 ? 'text-on-surface' : 'text-on-surface-variant'}`}>
              Address &amp; Location
            </span>
          </div>
          <div className="w-12 h-px bg-outline-variant/40" />
          <div className="flex items-center gap-2">
            <span
              className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center font-mono ${
                step >= 3
                  ? 'bg-primary-container text-on-primary-container'
                  : 'bg-surface-container-high text-on-surface-variant'
              }`}
            >
              3
            </span>
            <span className={`text-xs font-bold ${step >= 3 ? 'text-on-surface' : 'text-on-surface-variant'}`}>
              Diagnostic Tier
            </span>
          </div>
        </div>

        {/* Global Error Notice */}
        {errorMsg && (
          <div className="p-3.5 bg-error-container text-on-error-container text-xs rounded-xl border border-error/20 flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">error</span>
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="bg-surface-container p-space-xl rounded-2xl border border-outline-variant/40 shadow-xs">
          {/* ========================================================================= */}
          {/* STEP 1: VEHICLE SPECIFICATIONS */}
          {/* ========================================================================= */}
          {step === 1 && (
            <form onSubmit={handleNextStep} className="flex flex-col gap-space-lg">
              <div className="flex flex-col gap-1 border-b border-outline-variant/30 pb-space-sm">
                <span className="font-label-mono-sm text-xs font-bold text-primary uppercase tracking-widest">
                  STEP 1: VEHICLE SPECIFICATIONS
                </span>
                <h1 className="font-headline-md text-2xl font-bold text-on-surface">Target Vehicle Details</h1>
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
                  <span>Continue to Address &amp; Location</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </button>
              </div>
            </form>
          )}

          {/* ========================================================================= */}
          {/* STEP 2: DIRECT ADDRESS (MANDATORY) & OSM PIN (OPTIONAL) */}
          {/* ========================================================================= */}
          {step === 2 && (
            <form onSubmit={handleNextStep} className="flex flex-col gap-space-lg">
              <div className="flex flex-col gap-1 border-b border-outline-variant/30 pb-space-sm">
                <span className="font-label-mono-sm text-xs font-bold text-primary uppercase tracking-widest">
                  STEP 2: VEHICLE &amp; DEALER ADDRESS
                </span>
                <h1 className="font-headline-md text-2xl font-bold text-on-surface">
                  Where is the car located?
                </h1>
                <p className="font-body-sm text-xs text-on-surface-variant">
                  Enter the direct address with PIN code. Map pinning on OpenStreetMap is completely optional.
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

                {/* Direct Address Inputs (MANDATORY) */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                    Street Address / Dealership Yard / House *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 80 Feet Road, 4th Block or Plot 12, Auto Yard Strip"
                    value={streetAddress}
                    onChange={(e) => {
                      setStreetAddress(e.target.value);
                      setSelectedPreset(null);
                    }}
                    className="px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-body-md text-sm text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                      Landmark *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Near Sony World Signal or Opposite Metro Pillar 42"
                      value={landmark}
                      onChange={(e) => {
                        setLandmark(e.target.value);
                        setSelectedPreset(null);
                      }}
                      className="px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-body-md text-sm text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                        Postal PIN Code (Mandatory) *
                      </label>
                      <span className="text-[11px] font-mono text-primary font-semibold">6 Digits</span>
                    </div>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      pattern="[1-9][0-9]{5}"
                      placeholder="e.g. 560034 or 682024"
                      value={pincode}
                      onChange={(e) => {
                        setPincode(e.target.value.replace(/\D/g, '').slice(0, 6));
                        setSelectedPreset(null);
                      }}
                      className="px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-mono text-sm font-bold text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                      Dealer / Yard / Private Seller Name (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Spinny Hub, Cars24 Yard, or Private Seller"
                      value={dealerName}
                      onChange={(e) => {
                        setDealerName(e.target.value);
                        setSelectedPreset(null);
                      }}
                      className="px-3.5 py-2.5 bg-surface-container-lowest border border-outline-variant/40 rounded-lg font-body-md text-sm text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="font-label-mono-sm text-xs text-on-surface uppercase font-bold">
                      Seller / Yard Contact (+91) *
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
                </div>

                {/* ================================================================= */}
                {/* OPTIONAL OPENSTREETMAP PIN SECTION */}
                {/* ================================================================= */}
                <div className="mt-1">
                  {!hasPinnedLocation ? (
                    <div className="p-4 rounded-xl border border-dashed border-outline-variant/60 bg-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-[22px]">map</span>
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs font-bold text-on-surface font-headline-sm uppercase">
                              Pin Exact Spot on Map (Optional)
                            </h4>
                            <span className="px-1.5 py-0.5 rounded bg-surface-container text-on-surface-variant text-[10px] font-mono font-bold">
                              OPTIONAL
                            </span>
                          </div>
                          <p className="text-xs text-on-surface-variant mt-0.5">
                            Have an exact gate or basement parking spot? Pin it directly on OpenStreetMap or locate using your PIN code.
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={handleOpenMapWithAddress}
                          className="px-3.5 py-2 bg-primary text-on-primary font-bold text-xs rounded-lg hover:bg-primary/90 flex items-center gap-1.5 transition-colors shadow-xs"
                        >
                          <span className="material-symbols-outlined text-[16px]">pin_drop</span>
                          <span>Pin on OSM Map</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Displayed as small section after customer chooses to pin */
                    <div className="p-3.5 rounded-xl border border-emerald-500/40 bg-emerald-500/5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-[20px]">check_circle</span>
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-on-surface">Exact Spot Pinned on Map</span>
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-mono text-[10px] font-bold">
                              OSM VERIFIED
                            </span>
                          </div>
                          <p className="text-xs text-on-surface-variant font-mono truncate">
                            GPS: {latitude.toFixed(5)}° N, {longitude.toFixed(5)}° E
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setIsMapModalOpen(true)}
                          className="px-2.5 py-1.5 text-xs text-primary hover:text-primary-container font-semibold flex items-center gap-1 border border-outline-variant/30 rounded-md bg-surface-container"
                        >
                          <span className="material-symbols-outlined text-[14px]">edit_location</span>
                          <span>Change</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleRemovePin}
                          className="px-2.5 py-1.5 text-xs text-error hover:bg-error/10 font-medium rounded-md"
                          title="Remove map pin and use address only"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Quick Dealer Hub Presets */}
                <div className="flex flex-col gap-1.5 pt-1">
                  <span className="font-label-mono-sm text-[11px] text-on-surface-variant font-bold uppercase">
                    Or Select Popular Pre-Owned Hub / Dealership Preset:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {currentPresets.map((hub, idx) => {
                      const isSelected = selectedPreset === hub.name;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleSelectPreset(hub)}
                          className={`p-2.5 rounded-xl border text-left flex flex-col gap-0.5 transition-all text-xs ${
                            isSelected
                              ? 'bg-primary/10 border-primary text-on-surface shadow-xs font-bold'
                              : 'bg-surface-container-low border-outline-variant/30 text-on-surface-variant hover:bg-surface-container'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <strong className="text-on-surface font-semibold truncate">{hub.name}</strong>
                            {isSelected && (
                              <span className="material-symbols-outlined text-primary text-[16px]">check_circle</span>
                            )}
                          </div>
                          <span className="text-[11px] text-on-surface-variant truncate">
                            {hub.landmark} • PIN: {hub.pincode}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Dedicated Local Inspection Specialist Guarantee */}
                <div className="p-3.5 bg-surface-container-low border border-outline-variant/40 rounded-xl flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[22px]">verified_user</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-on-surface font-headline-sm flex items-center gap-1.5">
                      <span>Dedicated Local Inspection Specialist</span>
                      <span className="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold">GUARANTEED</span>
                    </span>
                    <span className="text-[11px] text-on-surface-variant font-body-sm">
                      A certified CarCentric diagnostic technician based in <strong className="text-primary font-bold">{city}</strong> will claim your order, verify vehicle access, and coordinate directly with the seller.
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
                  <span>Inspection Address:</span>
                  <strong className="font-body-sm text-right">
                    {streetAddress}, {landmark}, {city} - {pincode}
                  </strong>
                </div>
                <div className="flex justify-between font-body-sm text-xs text-on-surface">
                  <span>Map Location:</span>
                  {hasPinnedLocation ? (
                    <strong className="font-mono text-primary font-bold">
                      GPS: {latitude.toFixed(4)}° N, {longitude.toFixed(4)}° E (OSM Pinned)
                    </strong>
                  ) : (
                    <span className="text-on-surface-variant font-mono text-xs">
                      Direct Address Dispatch (PIN: {pincode})
                    </span>
                  )}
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

      {/* Real OpenStreetMap Modal */}
      <OsmMapPickerModal
        isOpen={isMapModalOpen}
        initialLat={latitude}
        initialLng={longitude}
        city={city}
        defaultSearchQuery={`${streetAddress} ${landmark} ${pincode}`.trim()}
        onConfirm={(newLat, newLng) => {
          setLatitude(newLat);
          setLongitude(newLng);
          setHasPinnedLocation(true);
        }}
        onClose={() => setIsMapModalOpen(false)}
      />
    </div>
  );
}
