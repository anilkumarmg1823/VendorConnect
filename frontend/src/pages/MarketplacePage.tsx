import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ProductCard } from '@/components/ProductCard';
import { EnquiryModal } from '@/components/EnquiryModal';
import { EmptyState, ErrorAlert, LoadingSpinner } from '@/components/ui/states';
import { api, getErrorMessage } from '@/services/api';
import { useAppSelector } from '@/hooks/useRedux';
import type { Category, Product } from '@/types';

export function MarketplacePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { language } = useAppSelector((s) => s.ui);
  const { lat, lng } = useAppSelector((s) => s.location);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [categoryId, setCategoryId] = useState(searchParams.get('categoryId') || '');
  const [availability, setAvailability] = useState(searchParams.get('availability') || '');
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [sortBy, setSortBy] = useState(searchParams.get('sortBy') || 'updatedAt');

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data.data || [])).catch(() => {});
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params: Record<string, string | number> = { sortBy, limit: 50 };
      if (search.trim()) params.search = search.trim();
      if (categoryId) params.categoryId = categoryId;
      if (availability) params.availability = availability;
      if (city.trim()) params.city = city.trim();
      if (lat !== null && lng !== null) {
        params.lat = lat;
        params.lng = lng;
      }

      const res = await api.get('/products', { params });
      setProducts(res.data.data || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, categoryId, availability, city, sortBy, lat, lng]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (search.trim()) next.set('search', search.trim());
    else next.delete('search');
    setSearchParams(next);
    loadProducts();
  };

  const clearFilters = () => {
    setSearch('');
    setCategoryId('');
    setAvailability('');
    setCity('');
    setSortBy('updatedAt');
    setSearchParams({});
  };

  const hasFilters = Boolean(search || categoryId || availability || city);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-3xl font-extrabold text-charcoal">Local Marketplace</h1>
        <p className="mt-1 text-sm text-gray-500">
          Browse real-time stock and pricing from admin-approved neighborhood vendors.
        </p>
      </div>

      {/* Filters bar */}
      <div className="mb-6 rounded-2xl border border-emerald-950/10 bg-white p-4 shadow-card space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products (English or ಕನ್ನಡ) or vendor name..."
              className="pl-9"
            />
          </div>
          <Button type="submit">Search</Button>
          {hasFilters && (
            <Button type="button" variant="outline" onClick={clearFilters}>
              <X className="h-4 w-4" />
              Clear
            </Button>
          )}
        </form>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 pt-1">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-gray-400 shrink-0" />
            <select
              aria-label="Filter by category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="h-9 w-full rounded-lg border border-gray-300 bg-white px-2.5 text-sm"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <select
            aria-label="Filter by availability"
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
            className="h-9 w-full rounded-lg border border-gray-300 bg-white px-2.5 text-sm"
          >
            <option value="">All Stock Statuses</option>
            <option value="AVAILABLE">Available</option>
            <option value="LIMITED_STOCK">Limited Stock</option>
            <option value="OUT_OF_STOCK">Out of Stock</option>
          </select>

          <Input
            aria-label="Filter by city"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Filter by city (e.g. Bengaluru, Ballari)"
            className="h-9"
          />

          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="h-9 w-full rounded-lg border border-gray-300 bg-white px-2.5 text-sm"
          >
            <option value="updatedAt">Recently Updated</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="distance">Nearest Vendor</option>
            <option value="name">Name (A–Z)</option>
          </select>
        </div>
      </div>

      {error && <ErrorAlert message={error} onRetry={loadProducts} />}

      {loading ? (
        <LoadingSpinner label="Loading fresh marketplace products..." />
      ) : products.length === 0 ? (
        <EmptyState
          title="No products match your filters"
          description="Try broadening your search term, clearing the category filter, or exploring another city."
          action={<Button onClick={clearFilters}>Reset Filters</Button>}
        />
      ) : (
        <>
          <p className="mb-4 text-xs font-medium text-gray-500">
            Showing <span className="font-bold text-charcoal">{products.length}</span> product(s) from approved shops
          </p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                language={language}
                onEnquire={(p) => setSelectedProduct(p)}
              />
            ))}
          </div>
        </>
      )}

      {selectedProduct && selectedProduct.vendor && (
        <EnquiryModal
          open={Boolean(selectedProduct)}
          onClose={() => setSelectedProduct(null)}
          vendorId={selectedProduct.vendorId}
          vendorName={selectedProduct.vendor.shopName || 'Vendor'}
          product={selectedProduct}
        />
      )}
    </div>
  );
}
