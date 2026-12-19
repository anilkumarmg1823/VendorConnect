import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, MapPin, Scale, Search, Tag, TrendingDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { EmptyState, ErrorAlert, LoadingSpinner } from '@/components/ui/states';
import { api, getErrorMessage } from '@/services/api';
import { useAppSelector } from '@/hooks/useRedux';
import {
  formatCurrency,
  formatDistance,
  formatRelativeTime,
  getAvailabilityMeta,
} from '@/lib/utils';
import type { ComparisonItem } from '@/types';

interface Suggestion {
  name: string;
  nameKn: string | null;
  vendorCount: number;
  units: string[];
}

interface ComparisonResponse {
  query: string;
  items: ComparisonItem[];
  unitMismatch: boolean;
  unitsFound: string[];
  unitWarning: string | null;
  summary: {
    unit: string;
    lowestPrice: number | null;
    highestPrice: number | null;
    vendorCount: number;
    savings: number;
  } | null;
  suggestions?: Suggestion[];
}

export function ProductComparisonPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { lat, lng } = useAppSelector((s) => s.location);

  const [inputQuery, setInputQuery] = useState(searchParams.get('q') || '');
  const [sortBy, setSortBy] = useState<'price' | 'distance'>('price');
  const [data, setData] = useState<ComparisonResponse | null>(null);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runComparison = useCallback(
    async (queryText: string) => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get('/products/compare', {
          params: {
            q: queryText,
            sortBy,
            ...(lat !== null && lng !== null ? { lat, lng } : {}),
          },
        });
        const payload = res.data.data as ComparisonResponse;
        setData(payload);
        if (payload.suggestions) {
          setSuggestions(payload.suggestions);
        }
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    },
    [sortBy, lat, lng]
  );

  // Fetch suggestions once
  useEffect(() => {
    api
      .get('/products/compare')
      .then((res) => setSuggestions(res.data.data.suggestions || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const q = searchParams.get('q') || '';
    if (q) {
      setInputQuery(q);
      runComparison(q);
    }
  }, [searchParams, runComparison]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputQuery.trim();
    if (!trimmed) return;
    setSearchParams({ q: trimmed });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-charcoal">Compare Product Prices</h1>
        <p className="mt-1 text-sm text-gray-500">
          Side-by-side prices across nearby vendors with automatic incompatible-unit protection.
        </p>
      </div>

      {/* Search form */}
      <div className="rounded-2xl border border-emerald-950/10 bg-white p-5 shadow-card space-y-4">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder="Type a product name (e.g., Tomato, Onion, Potato, Banana)..."
              className="pl-10 h-11"
            />
          </div>
          <div className="flex gap-2">
            <select
              aria-label="Sort comparison"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'price' | 'distance')}
              className="h-11 rounded-lg border border-gray-300 bg-white px-3 text-sm"
            >
              <option value="price">Sort: Lowest Price</option>
              <option value="distance">Sort: Nearest Vendor</option>
            </select>
            <Button type="submit" size="lg">
              <Scale className="h-4 w-4" />
              Compare
            </Button>
          </div>
        </form>

        {suggestions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-gray-500">Try comparing:</span>
            {suggestions.slice(0, 8).map((s) => (
              <button
                key={s.name}
                type="button"
                onClick={() => setSearchParams({ q: s.name })}
                className="rounded-full border border-emerald-200 bg-accent/60 px-3 py-1 text-xs font-semibold text-primary-dark hover:bg-accent"
              >
                {s.name}{' '}
                <span className="opacity-70">({s.vendorCount})</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {error && <ErrorAlert message={error} />}

      {loading ? (
        <LoadingSpinner label="Comparing prices across vendors..." />
      ) : !searchParams.get('q') ? (
        <EmptyState
          title="Pick a product to compare"
          description="Select Tomato or Banana above to see price ranking and unit-mismatch detection in action."
          icon={<Scale className="h-6 w-6" />}
        />
      ) : data && data.items.length === 0 ? (
        <EmptyState
          title={`No listings found for "${data.query}"`}
          description="Try another product name such as Tomato, Onion, Potato, or Banana."
        />
      ) : data ? (
        <div className="space-y-5">
          {/* Unit mismatch safety warning */}
          {data.unitMismatch && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
              <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
              <div>
                <p className="font-bold">Incompatible Measurement Units Detected</p>
                <p className="mt-0.5">{data.unitWarning}</p>
              </div>
            </div>
          )}

          {/* Summary cards when units match */}
          {data.summary && !data.unitMismatch && (
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <p className="text-xs font-semibold uppercase text-emerald-700">Lowest Available Price</p>
                <p className="mt-1 text-2xl font-extrabold text-primary-dark">
                  {data.summary.lowestPrice !== null ? formatCurrency(data.summary.lowestPrice) : '—'}{' '}
                  <span className="text-xs font-medium">/ {data.summary.unit}</span>
                </p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-white p-4">
                <p className="text-xs font-semibold uppercase text-gray-500">Vendors Compared</p>
                <p className="mt-1 text-2xl font-extrabold text-charcoal">{data.summary.vendorCount}</p>
              </div>
              <div className="rounded-xl border border-orange-200 bg-orange-50 p-4">
                <p className="text-xs font-semibold uppercase text-secondary">Potential Savings</p>
                <p className="mt-1 text-2xl font-extrabold text-secondary flex items-center gap-1">
                  <TrendingDown className="h-5 w-5" />
                  {formatCurrency(data.summary.savings)} / {data.summary.unit}
                </p>
              </div>
            </div>
          )}

          {/* Comparison table */}
          <div className="overflow-x-auto rounded-2xl border border-emerald-950/10 bg-white shadow-card">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-emerald-50/70 text-xs font-bold uppercase tracking-wider text-primary-dark">
                <tr>
                  <th className="px-4 py-3.5">Product</th>
                  <th className="px-4 py-3.5">Vendor</th>
                  <th className="px-4 py-3.5">Price</th>
                  <th className="px-4 py-3.5">Unit</th>
                  <th className="px-4 py-3.5">Availability</th>
                  <th className="px-4 py-3.5">Distance</th>
                  <th className="px-4 py-3.5">Updated</th>
                  <th className="px-4 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.items.map((item, idx) => {
                  const avail = getAvailabilityMeta(item.availabilityStatus);
                  const isBestPrice = !data.unitMismatch && idx === 0 && sortBy === 'price' && item.availabilityStatus !== 'OUT_OF_STOCK';
                  return (
                    <tr
                      key={item.productId}
                      className={isBestPrice ? 'bg-emerald-50/40' : 'hover:bg-gray-50'}
                    >
                      <td className="px-4 py-3.5 font-semibold text-charcoal">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span>{item.name}</span>
                          {isBestPrice && <Badge>Best Price</Badge>}
                        </div>
                        {item.nameKn && (
                          <span className="font-kannada text-xs font-normal text-gray-500">
                            {item.nameKn}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <Link
                          to={`/vendors/${item.vendor.id}`}
                          className="font-semibold text-primary hover:underline"
                        >
                          {item.vendor.shopName}
                        </Link>
                        <p className="text-xs text-gray-500">{item.vendor.city}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        {item.activeOffer ? (
                          <div>
                            <span className="inline-flex items-center gap-1 font-extrabold text-secondary">
                              <Tag className="h-3.5 w-3.5" />
                              {formatCurrency(item.effectivePrice)}
                            </span>
                            <span className="ml-1.5 text-xs text-gray-400 line-through">
                              {formatCurrency(item.price)}
                            </span>
                          </div>
                        ) : (
                          <span className="font-extrabold text-charcoal">
                            {formatCurrency(item.price)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-gray-700">{item.unit}</td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${avail.className}`}>
                          {avail.label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-gray-700">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-primary" />
                          {formatDistance(item.distanceKm)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-gray-500">
                        {formatRelativeTime(item.updatedAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Button asChild size="sm" variant="outline">
                          <Link to={`/vendors/${item.vendor.id}`}>View Shop</Link>
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}
