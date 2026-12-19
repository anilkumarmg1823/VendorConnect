import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Link } from 'react-router-dom';
import { formatDistance } from '@/lib/utils';
import type { Vendor } from '@/types';

// Custom clean divIcons so Leaflet markers never break under Vite bundling
const userIcon = L.divIcon({
  className: 'custom-user-marker',
  html: `<div style="width:18px;height:18px;background:#2563eb;border:3px solid #fff;border-radius:50%;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

const vendorIcon = L.divIcon({
  className: 'custom-vendor-marker',
  html: `<div style="width:26px;height:26px;background:#166534;border:3px solid #fff;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-size:12px;font-weight:700;box-shadow:0 2px 8px rgba(0,0,0,0.3);">S</div>`,
  iconSize: [26, 26],
  iconAnchor: [13, 13],
});

function RecenterMap({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom(), { animate: true });
  }, [center, map]);
  return null;
}

interface VendorMapProps {
  center: [number, number];
  radiusKm?: number;
  vendors: Vendor[];
  heightClass?: string;
}

export function VendorMap({ center, radiusKm, vendors, heightClass = 'h-[420px]' }: VendorMapProps) {
  return (
    <div className={`w-full overflow-hidden rounded-xl border border-emerald-950/10 shadow-card ${heightClass}`}>
      <MapContainer center={center} zoom={12} scrollWheelZoom className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <RecenterMap center={center} />

        <Marker position={center} icon={userIcon}>
          <Popup>
            <div className="text-xs font-semibold text-blue-700">Your Selected Location</div>
          </Popup>
        </Marker>

        {radiusKm && radiusKm > 0 && (
          <Circle
            center={center}
            radius={radiusKm * 1000}
            pathOptions={{
              color: '#166534',
              fillColor: '#16a34a',
              fillOpacity: 0.08,
              weight: 1.5,
            }}
          />
        )}

        {vendors.map((vendor) => (
          <Marker
            key={vendor.id}
            position={[vendor.latitude, vendor.longitude]}
            icon={vendorIcon}
          >
            <Popup>
              <div className="min-w-[180px] space-y-1">
                <p className="font-bold text-sm text-[#166534]">{vendor.shopName}</p>
                <p className="text-xs text-gray-600">{vendor.businessCategory}</p>
                <p className="text-xs text-gray-500">{vendor.address}</p>
                {vendor.distanceKm !== null && vendor.distanceKm !== undefined && (
                  <p className="text-xs font-semibold text-[#ea580c]">
                    Distance: {formatDistance(vendor.distanceKm)}
                  </p>
                )}
                <Link
                  to={`/vendors/${vendor.id}`}
                  className="mt-1 inline-block text-xs font-semibold text-[#166534] underline"
                >
                  Open shop page →
                </Link>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
