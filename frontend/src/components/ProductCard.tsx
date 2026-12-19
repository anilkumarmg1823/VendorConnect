import { Link } from 'react-router-dom';
import { MapPin, Scale, MessageSquare, Store, Tag, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getProductImageUrl } from '@/lib/images';
import {
  formatCurrency,
  formatDistance,
  formatRelativeTime,
  getAvailabilityMeta,
} from '@/lib/utils';
import type { Product } from '@/types';

interface ProductCardProps {
  product: Product;
  language?: 'en' | 'kn';
  onEnquire?: (product: Product) => void;
}

export function ProductCard({ product, language = 'en', onEnquire }: ProductCardProps) {
  const avail = getAvailabilityMeta(product.availabilityStatus);
  const activeOffer = product.activeOffer ?? product.offers?.[0] ?? null;
  const imgUrl = getProductImageUrl(product);

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-emerald-950/10 bg-white shadow-card transition-all hover:shadow-card-hover">
      <div className="relative h-44 w-full overflow-hidden bg-gradient-to-br from-emerald-50 via-accent/60 to-orange-50">
        <img
          src={imgUrl}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-black/10 pointer-events-none" />

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-sm ${avail.className}`}
          >
            {language === 'kn' ? avail.labelKn : avail.label}
          </span>
        </div>

        {activeOffer && (
          <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
            <Tag className="h-3 w-3" />
            {activeOffer.discountPercentage}% OFF
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-charcoal group-hover:text-primary">
              {product.name}
            </h3>
            {product.nameKn && (
              <p className="font-kannada text-xs font-medium text-gray-500">{product.nameKn}</p>
            )}
          </div>
          <div className="text-right">
            {activeOffer ? (
              <>
                <p className="text-lg font-extrabold text-secondary">
                  {formatCurrency(activeOffer.discountedPrice)}
                </p>
                <p className="text-xs text-gray-400 line-through">
                  {formatCurrency(product.price)} / {product.unit}
                </p>
              </>
            ) : (
              <>
                <p className="text-lg font-extrabold text-primary">
                  {formatCurrency(product.price)}
                </p>
                <p className="text-xs text-gray-500">per {product.unit}</p>
              </>
            )}
          </div>
        </div>

        {product.description && (
          <p className="mt-2 line-clamp-2 text-xs text-gray-500">{product.description}</p>
        )}

        <div className="mt-3 space-y-1.5 border-t border-gray-100 pt-3 text-xs text-gray-600">
          {product.vendor && (
            <Link
              to={`/vendors/${product.vendor.id}`}
              className="flex items-center justify-between font-medium text-charcoal hover:text-primary"
            >
              <span className="truncate">{product.vendor.shopName}</span>
              {product.distanceKm !== null && product.distanceKm !== undefined && (
                <span className="ml-2 inline-flex shrink-0 items-center gap-0.5 text-primary">
                  <MapPin className="h-3 w-3" />
                  {formatDistance(product.distanceKm)}
                </span>
              )}
            </Link>
          )}
          <div className="flex items-center justify-between text-[11px] text-gray-400">
            <span>Stock: {product.stockQuantity} {product.unit}</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {formatRelativeTime(product.updatedAt)}
            </span>
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <Button
            asChild
            variant="outline"
            size="sm"
            className="flex-1"
          >
            <Link to={`/compare?q=${encodeURIComponent(product.name)}`}>
              <Scale className="h-3.5 w-3.5" />
              Compare
            </Link>
          </Button>
          {onEnquire ? (
            <Button
              size="sm"
              className="flex-1"
              onClick={() => onEnquire(product)}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Enquire
            </Button>
          ) : (
            <Button asChild size="sm" className="flex-1">
              <Link to={`/vendors/${product.vendor?.id || product.vendorId}`}>
                View Shop
              </Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
