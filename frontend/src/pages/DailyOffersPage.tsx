import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, MapPin, Search, Tag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyState, ErrorAlert, LoadingSpinner } from '@/components/ui/states';
import { api, getErrorMessage } from '@/services/api';
import { useAppSelector } from '@/hooks/useRedux';
import { getProductImageUrl } from '@/lib/images';
import { formatCurrency, formatDistance, formatTimeRemaining } from '@/lib/utils';
import type { Category, Offer } from '@/types';

export function DailyOffersPage() {
  const { lat, lng } = useAppSelector((s) => s.location);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [sortBy, setSortBy] = useState('discount');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data.data || [])).catch(() => {});
  }, []);

  const loadOffers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/offers', {
        params: {
          sortBy,
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(categoryId ? { categoryId } : {}),
          ...(lat !== null && lng !== null ? { lat, lng } : {}),
        },
      });
      setOffers(res.data.data || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, categoryId, sortBy, lat, lng]);

  useEffect(() => {
    loadOffers();
  }, [loadOffers]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-orange-600 to-amber-500 p-6 sm:p-8 text-white shadow-lg">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
          <Tag className="h-3.5 w-3.5" />
          Auto-Expiring End-of-Day Deals
        </span>
        <h1 className="mt-3 text-3xl font-extrabold">Daily Discount Offers</h1>
        <p className="mt-1 max-w-2xl text-sm text-orange-50">
          Save money on fresh local produce while helping neighborhood vendors prevent end-of-day food waste.
          Expired offers are automatically hidden by the backend.
        </p>
      </div>

      <div className="grid gap-3 rounded-2xl border border-emerald-950/10 bg-white p-4 shadow-card sm:grid-cols-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search offer or product..."
            className="pl-9"
          />
        </div>
        <select
          aria-label="Filter offers by category"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Sort offers"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm"
        >
          <option value="discount">Highest Discount</option>
          <option value="expiry">Expiring Soonest</option>
          <option value="distance">Nearest Vendor</option>
        </select>
      </div>

      {error && <ErrorAlert message={error} onRetry={loadOffers} />}

      {loading ? (
        <LoadingSpinner label="Loading live discount offers..." />
      ) : offers.length === 0 ? (
        <EmptyState
          title="No active offers right now"
          description="Check back later in the day when local vendors publish evening clearance deals."
          icon={<Tag className="h-6 w-6" />}
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {offers.map((offer) => (
            <div
              key={offer.id}
              className="flex flex-col overflow-hidden rounded-xl border border-orange-200 bg-white shadow-card transition-shadow hover:shadow-card-hover"
            >
              <div className="relative h-40 w-full overflow-hidden bg-orange-50">
                <img
                  src={getProductImageUrl({
                    image: offer.product?.image,
                    name: offer.product?.name || offer.title || '',
                    nameKn: offer.product?.nameKn,
                    category: offer.product?.category,
                  })}
                  alt={offer.product?.name || offer.title || 'Offer'}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-extrabold text-white shadow">
                  <Tag className="h-3 w-3" />
                  {offer.discountPercentage}% OFF
                </span>
                <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50/95 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                  <Clock className="h-3 w-3" />
                  {formatTimeRemaining(offer.expiryTime)}
                </span>
              </div>
              <div className="flex flex-1 flex-col justify-between p-5">
              <div>
                <h3 className="text-lg font-bold text-charcoal">
                  {offer.title || offer.product?.name}
                </h3>
                <p className="text-sm font-medium text-primary">
                  {offer.product?.name}
                  {offer.product?.nameKn ? ` (${offer.product.nameKn})` : ''}
                </p>
                {offer.description && (
                  <p className="mt-2 text-xs text-gray-600">{offer.description}</p>
                )}

                <div className="mt-3 space-y-1 text-xs text-gray-500">
                  <p className="font-semibold text-charcoal">{offer.vendor?.shopName}</p>
                  <p className="flex items-center justify-between">
                    <span>{offer.vendor?.city}</span>
                    {offer.distanceKm !== null && offer.distanceKm !== undefined && (
                      <span className="inline-flex items-center gap-1 text-primary font-medium">
                        <MapPin className="h-3 w-3" />
                        {formatDistance(offer.distanceKm)}
                      </span>
                    )}
                  </p>
                  <p>Offer Quantity Left: {offer.quantityAvailable} {offer.product?.unit || 'units'}</p>
                </div>
              </div>

              <div className="mt-4 flex items-end justify-between border-t border-gray-100 pt-3">
                <div>
                  <p className="text-2xl font-extrabold text-secondary">
                    {formatCurrency(offer.discountedPrice)}
                    <span className="ml-1 text-xs font-normal text-gray-500">/{offer.product?.unit}</span>
                  </p>
                  <p className="text-xs text-gray-400 line-through">
                    Was {formatCurrency(offer.originalPrice)}
                  </p>
                </div>
                <Button asChild size="sm">
                  <Link to={`/vendors/${offer.vendorId}`}>Visit Shop</Link>
                </Button>
              </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
