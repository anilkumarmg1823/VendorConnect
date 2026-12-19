import { useCallback, useEffect, useState } from 'react';
import { LocateFixed, MapPin, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { VendorCard } from '@/components/VendorCard';
import { VendorMap } from '@/components/VendorMap';
import { EmptyState, ErrorAlert, LoadingSpinner } from '@/components/ui/states';
import { api, getErrorMessage } from '@/services/api';
import { useAppDispatch, useAppSelector } from '@/hooks/useRedux';
import { setLocation, setRadiusKm } from '@/store/locationSlice';
import { addToast } from '@/store/uiSlice';
import type { Vendor } from '@/types';

const PRESET_AREAS = [
  { label: 'Basavanagudi', full: 'Basavanagudi, Bengaluru', lat: 12.9452, lng: 77.5714 },
  { label: 'Jayanagar', full: 'Jayanagar, Bengaluru', lat: 12.9279, lng: 77.5838 },
  { label: 'Malleswaram', full: 'Malleswaram, Bengaluru', lat: 13.0031, lng: 77.5643 },
  { label: 'Indiranagar', full: 'Indiranagar, Bengaluru', lat: 12.9719, lng: 77.6412 },
  { label: 'Ballari (Bellary)', full: 'Ballari (Bellary), Karnataka', lat: 15.1394, lng: 76.9214 },
  { label: 'Ballari Gandhi Nagar', full: 'Gandhi Nagar, Ballari', lat: 15.1512, lng: 76.9351 },
];

export function NearbyVendorsPage() {
  const dispatch = useAppDispatch();
  const { lat, lng, label, radiusKm } = useAppSelector((s) => s.location);

  const [manualLat, setManualLat] = useState(String(lat ?? 12.945));
  const [manualLng, setManualLng] = useState(String(lng ?? 77.575));
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [geoMessage, setGeoMessage] = useState('');

  const activeLat = lat ?? 12.945;
  const activeLng = lng ?? 77.575;

  const fetchNearby = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/locations/nearby', {
        params: {
          lat: activeLat,
          lng: activeLng,
          radiusKm,
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(category ? { category } : {}),
        },
      });
      setVendors(res.data.data.vendors || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [activeLat, activeLng, radiusKm, search, category]);

  useEffect(() => {
    fetchNearby();
  }, [fetchNearby]);

  const handleUseBrowserLocation = () => {
    setGeoMessage('');
    if (!navigator.geolocation) {
      setGeoMessage('Browser geolocation is not supported on this device. Use manual coordinates or presets.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const newLat = Number(pos.coords.latitude.toFixed(5));
        const newLng = Number(pos.coords.longitude.toFixed(5));
        setManualLat(String(newLat));
        setManualLng(String(newLng));
        dispatch(setLocation({ lat: newLat, lng: newLng, label: 'Current Browser Location', source: 'geolocation' }));
        dispatch(addToast({ title: 'Location updated using GPS', variant: 'success' }));
      },
      () => {
        setGeoMessage('Location permission denied. You can still choose a neighborhood preset or enter coordinates manually.');
      },
      { timeout: 10000 }
    );
  };

  const applyManualCoordinates = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedLat = Number(manualLat);
    const parsedLng = Number(manualLng);
    if (!Number.isFinite(parsedLat) || parsedLat < -90 || parsedLat > 90) {
      setGeoMessage('Latitude must be between -90 and 90.');
      return;
    }
    if (!Number.isFinite(parsedLng) || parsedLng < -180 || parsedLng > 180) {
      setGeoMessage('Longitude must be between -180 and 180.');
      return;
    }
    setGeoMessage('');
    dispatch(setLocation({ lat: parsedLat, lng: parsedLng, label: `${parsedLat.toFixed(3)}, ${parsedLng.toFixed(3)}`, source: 'manual' }));
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-charcoal">Nearby Vendor Discovery</h1>
          <p className="mt-1 text-sm text-gray-500">
            Powered by Leaflet &amp; OpenStreetMap with Haversine distance ranking — no paid map APIs.
          </p>
        </div>
        <Button onClick={handleUseBrowserLocation} variant="secondary">
          <LocateFixed className="h-4 w-4" />
          Use My Location
        </Button>
      </div>

      {geoMessage && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-800">
          {geoMessage}
        </div>
      )}

      {/* Location & filter controls */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-4 rounded-2xl border border-emerald-950/10 bg-white p-5 shadow-card">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-primary">Selected Origin</p>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-charcoal">
              <MapPin className="h-4 w-4 text-secondary" />
              {label} ({activeLat.toFixed(4)}, {activeLng.toFixed(4)})
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PRESET_AREAS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setManualLat(String(preset.lat));
                  setManualLng(String(preset.lng));
                  dispatch(setLocation({ lat: preset.lat, lng: preset.lng, label: preset.full, source: 'manual' }));
                }}
                className="rounded-full border border-emerald-200 bg-accent/60 px-3 py-1 text-xs font-semibold text-primary-dark hover:bg-accent"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <form onSubmit={applyManualCoordinates} className="space-y-3 border-t pt-3">
            <p className="text-xs font-semibold text-gray-500">Manual Location Coordinates</p>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <Label htmlFor="man-lat" className="text-xs">Latitude</Label>
                <Input id="man-lat" value={manualLat} onChange={(e) => setManualLat(e.target.value)} className="h-9" />
              </div>
              <div>
                <Label htmlFor="man-lng" className="text-xs">Longitude</Label>
                <Input id="man-lng" value={manualLng} onChange={(e) => setManualLng(e.target.value)} className="h-9" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="radius" className="text-xs shrink-0">Radius: {radiusKm} km</Label>
              <input
                id="radius"
                type="range"
                min={1}
                max={50}
                value={radiusKm}
                onChange={(e) => dispatch(setRadiusKm(Number(e.target.value)))}
                className="flex-1 accent-[#166534]"
              />
            </div>
            <Button type="submit" size="sm" variant="outline" className="w-full">
              Apply Location
            </Button>
          </form>

          <div className="space-y-2.5 border-t pt-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search vendor or product name..."
                className="pl-9 h-9"
              />
            </div>
            <select
              aria-label="Filter vendor category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-9 w-full rounded-lg border border-gray-300 bg-white px-2.5 text-sm"
            >
              <option value="">All Shop Categories</option>
              <option value="Vegetables">Vegetables</option>
              <option value="Fruits">Fruits</option>
              <option value="Dairy">Dairy</option>
              <option value="Grains & Pulses">Grains &amp; Pulses</option>
              <option value="Bakery & Snacks">Bakery &amp; Snacks</option>
              <option value="Spices & Oils">Spices &amp; Oils</option>
            </select>
          </div>
        </div>

        <div className="lg:col-span-7">
          <VendorMap center={[activeLat, activeLng]} radiusKm={radiusKm} vendors={vendors} heightClass="h-[460px]" />
        </div>
      </div>

      {error && <ErrorAlert message={error} onRetry={fetchNearby} />}

      {loading ? (
        <LoadingSpinner label="Calculating distances to nearby vendors..." />
      ) : vendors.length === 0 ? (
        <EmptyState
          title="No approved vendors found within this radius"
          description="Increase the search radius or choose another location preset above."
        />
      ) : (
        <div>
          <h2 className="mb-4 text-lg font-bold text-charcoal">
            {vendors.length} Nearby Shop(s) Sorted by Distance
          </h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {vendors.map((v) => (
              <VendorCard key={v.id} vendor={v} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
