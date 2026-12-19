import { Link } from 'react-router-dom';
import { MapPin, Package, Tag, Clock, Store } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { getVendorImageUrl } from '@/lib/images';
import { formatDistance } from '@/lib/utils';
import type { Vendor } from '@/types';

export function VendorCard({ vendor }: { vendor: Vendor }) {
  const imgUrl = getVendorImageUrl(vendor);

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-emerald-950/10 bg-white shadow-card transition-all hover:shadow-card-hover">
      <div className="relative h-40 bg-gradient-to-br from-primary via-primary-light to-emerald-600 p-4 text-white">
        <img
          src={imgUrl}
          alt={vendor.shopName}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-black/10" />
        <div className="relative flex h-full flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <Badge className="bg-white/90 text-primary-dark border-none">
              {vendor.businessCategory}
            </Badge>
            {vendor.distanceKm !== null && vendor.distanceKm !== undefined && (
              <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-bold text-white shadow-sm">
                <MapPin className="h-3 w-3" />
                {formatDistance(vendor.distanceKm)}
              </span>
            )}
          </div>
          <div className="flex items-end gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/95 text-primary shadow">
              <Store className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-base font-bold text-white">{vendor.shopName}</h3>
              <p className="truncate text-xs text-white/85">{vendor.city}, {vendor.state}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="line-clamp-2 text-sm text-gray-600">
          {vendor.description || `Fresh local ${vendor.businessCategory.toLowerCase()} shop operated by ${vendor.ownerName}.`}
        </p>
        <p className="mt-2 truncate text-xs text-gray-500">
          <MapPin className="mr-1 inline h-3.5 w-3.5 text-primary" />
          {vendor.address}
        </p>
        {vendor.openingHours && (
          <p className="mt-1 text-xs text-gray-500">
            <Clock className="mr-1 inline h-3.5 w-3.5 text-gray-400" />
            {vendor.openingHours}
          </p>
        )}

        <div className="mt-4 flex items-center gap-3 border-t border-gray-100 pt-3 text-xs font-medium text-gray-600">
          <span className="inline-flex items-center gap-1">
            <Package className="h-3.5 w-3.5 text-primary" />
            {vendor._count?.products ?? 0} Products
          </span>
          {(vendor._count?.offers ?? 0) > 0 && (
            <span className="inline-flex items-center gap-1 text-secondary">
              <Tag className="h-3.5 w-3.5" />
              {vendor._count?.offers} Active Offers
            </span>
          )}
        </div>

        <Button asChild size="sm" className="mt-4 w-full">
          <Link to={`/vendors/${vendor.id}`}>Visit Shop</Link>
        </Button>
      </div>
    </div>
  );
}
