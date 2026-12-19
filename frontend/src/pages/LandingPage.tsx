import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  MapPin,
  Mic,
  Scale,
  Search,
  ShieldCheck,
  Store,
  Tag,
  TrendingDown,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ProductCard } from '@/components/ProductCard';
import { VendorCard } from '@/components/VendorCard';
import { api } from '@/services/api';
import { useAppSelector } from '@/hooks/useRedux';
import { getCategoryImageUrl, getProductImageUrl } from '@/lib/images';
import { formatCurrency, formatTimeRemaining } from '@/lib/utils';
import type { Category, Offer, Product, Vendor } from '@/types';

export function LandingPage() {
  const { language } = useAppSelector((s) => s.ui);
  const { lat, lng } = useAppSelector((s) => s.location);
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);

  useEffect(() => {
    const coordParams = lat && lng ? { lat, lng } : {};
    Promise.all([
      api.get('/categories'),
      api.get('/vendors', { params: { ...coordParams, limit: 4 } }),
      api.get('/products', { params: { ...coordParams, limit: 4 } }),
      api.get('/offers', { params: { ...coordParams, limit: 3 } }),
    ])
      .then(([catRes, venRes, prodRes, offRes]) => {
        setCategories(catRes.data.data || []);
        setVendors(venRes.data.data || []);
        setProducts(prodRes.data.data || []);
        setOffers(offRes.data.data || []);
      })
      .catch(() => {});
  }, [lat, lng]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(query.trim() ? `/marketplace?search=${encodeURIComponent(query.trim())}` : '/marketplace');
  };

  return (
    <div className="w-full">
      {/* Full-bleed Hero Section with vibrant background image */}
      <section className="relative flex min-h-[540px] w-full flex-col justify-between overflow-hidden bg-[#0f3d21] text-white sm:min-h-[600px]">
        <img
          src="/images/hero-market.jpg"
          alt="Fresh local vegetable and fruit market"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        {/* Clean dark-green readability gradient over the photo */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0d351c]/90 via-[#14532d]/72 to-[#0d351c]/35" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0d351c]/85 via-transparent to-[#0d351c]/25" />

        <div className="relative flex flex-1 items-center w-full px-4 py-16 sm:px-6 lg:px-10">
          <div className="max-w-2xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/25 px-3.5 py-1.5 text-xs font-semibold text-emerald-50 backdrop-blur-sm">
              <MapPin className="h-3.5 w-3.5 text-orange-300" />
              Community-Driven Local Commerce • Bengaluru, Ballari &amp; Beyond
            </div>
            <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl drop-shadow-sm">
              Fresh Local Produce,{' '}
              <span className="text-orange-300">Compared Fairly</span> Near You
            </h1>
            <p className="max-w-xl text-base sm:text-lg text-emerald-50/95 leading-relaxed drop-shadow-sm">
              Discover verified neighborhood shops, compare real-time daily prices across
              vendors, claim end-of-day discount offers, and let local vendors update stock
              effortlessly using Kannada voice assistance.
            </p>

            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5 max-w-xl pt-1">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search tomatoes, milk, rice, or shops..."
                  className="h-12 pl-10 bg-white text-charcoal border-none shadow-xl"
                />
              </div>
              <Button type="submit" variant="secondary" size="lg" className="h-12 px-7 shadow-xl">
                Explore Market
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <div className="flex flex-wrap gap-2.5 pt-1 text-xs font-semibold text-white">
              <Link to="/nearby" className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/25 px-3.5 py-1.5 backdrop-blur-sm hover:bg-black/40 transition-colors">
                <Compass className="h-3.5 w-3.5 text-orange-300" />
                OpenStreetMap Discovery
              </Link>
              <Link to="/compare?q=Tomato" className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/25 px-3.5 py-1.5 backdrop-blur-sm hover:bg-black/40 transition-colors">
                <Scale className="h-3.5 w-3.5 text-orange-300" />
                Compare Tomato Prices
              </Link>
              <Link to="/register/vendor" className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/25 px-3.5 py-1.5 backdrop-blur-sm hover:bg-black/40 transition-colors">
                <Mic className="h-3.5 w-3.5 text-orange-300" />
                Kannada Voice Enabled
              </Link>
            </div>
          </div>
        </div>

        {/* Sleek bottom highlights strip spanning full width */}
        <div className="relative w-full border-t border-white/15 bg-black/30 backdrop-blur-md">
          <div className="grid w-full grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/15 px-4 sm:px-6 lg:px-10">
            {[
              { icon: Store, title: 'Approved Local Vendors', desc: 'Admin-verified shops in Bengaluru & Ballari' },
              { icon: TrendingDown, title: 'Smart Price Compare', desc: 'Unit-safe ranking by price & distance' },
              { icon: Tag, title: 'End-of-Day Offers', desc: 'Auto-expiring evening discount deals' },
              { icon: Mic, title: 'ಕನ್ನಡ Voice Updates', desc: 'Speak to draft & confirm stock updates' },
            ].map((f) => (
              <div key={f.title} className="flex items-center gap-3 py-4 px-2 sm:px-5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-orange-500 text-white shadow">
                  <f.icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">{f.title}</p>
                  <p className="truncate text-xs text-emerald-100/85">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories strip (full width) */}
      {categories.length > 0 && (
        <section className="w-full px-4 py-12 sm:px-6 lg:px-10">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-extrabold text-charcoal">Browse by Category</h2>
              <p className="text-sm text-gray-500">Fresh essentials from local farmers and neighborhood grocers</p>
            </div>
            <Link to="/marketplace" className="text-sm font-semibold text-primary hover:underline">
              View all →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/marketplace?categoryId=${cat.id}`}
                className="group overflow-hidden rounded-xl border border-emerald-950/10 bg-white text-center shadow-card transition-all hover:border-primary/40 hover:shadow-card-hover"
              >
                <div className="h-24 w-full overflow-hidden bg-accent/40">
                  <img
                    src={getCategoryImageUrl(cat.name)}
                    alt={cat.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-3">
                  <span className="block text-sm font-bold text-charcoal group-hover:text-primary">{cat.name}</span>
                  {cat.nameKn && (
                    <span className="block mt-0.5 font-kannada text-xs text-gray-500">{cat.nameKn}</span>
                  )}
                  <span className="mt-2 inline-block rounded-full bg-accent px-2.5 py-0.5 text-[10px] font-semibold text-primary-dark">
                    {cat._count?.products ?? 0} {(cat._count?.products ?? 0) === 1 ? 'item' : 'items'}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Active End-of-Day Offers */}
      {offers.length > 0 && (
        <section className="bg-orange-50/70 border-y border-orange-100 py-12">
          <div className="w-full px-4 sm:px-6 lg:px-10">
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-bold text-secondary mb-2">
                  <Tag className="h-3.5 w-3.5" />
                  Live End-of-Day Deals
                </span>
                <h2 className="text-2xl font-extrabold text-charcoal">Today’s Discount Offers</h2>
              </div>
              <Link to="/offers" className="text-sm font-semibold text-secondary hover:underline">
                Browse all offers →
              </Link>
            </div>
            <div className="grid gap-5 md:grid-cols-3">
              {offers.map((offer) => (
                <div
                  key={offer.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-orange-200 bg-white shadow-card transition-shadow hover:shadow-card-hover"
                >
                  <div className="relative h-36 w-full overflow-hidden bg-orange-50">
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
                    <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-black/15" />
                    <span className="absolute left-3 top-3 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-extrabold text-white shadow">
                      {offer.discountPercentage}% OFF
                    </span>
                    <span className="absolute right-3 top-3 text-xs font-semibold text-amber-800 bg-amber-50/95 border border-amber-200 px-2 py-0.5 rounded-full">
                      {formatTimeRemaining(offer.expiryTime)}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <h3 className="text-lg font-bold text-charcoal">
                        {offer.product?.name || offer.title}
                      </h3>
                      <p className="text-xs text-gray-500">{offer.vendor?.shopName} • {offer.vendor?.city}</p>
                      <p className="mt-2 text-sm text-gray-600 line-clamp-2">{offer.description}</p>
                    </div>
                    <div className="mt-4 flex items-end justify-between border-t border-gray-100 pt-3">
                      <div>
                        <span className="text-2xl font-extrabold text-secondary">
                          {formatCurrency(offer.discountedPrice)}
                        </span>
                        <span className="ml-2 text-xs text-gray-400 line-through">
                          {formatCurrency(offer.originalPrice)}
                        </span>
                      </div>
                      <Button asChild size="sm" variant="outline">
                        <Link to={`/vendors/${offer.vendorId}`}>Shop Deal</Link>
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured Products */}
      <section className="w-full px-4 py-12 sm:px-6 lg:px-10">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-extrabold text-charcoal">Freshly Updated Products</h2>
            <p className="text-sm text-gray-500">Live availability and prices directly from local vendors</p>
          </div>
          <Link to="/marketplace" className="text-sm font-semibold text-primary hover:underline">
            Explore marketplace →
          </Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} language={language} />
          ))}
        </div>
      </section>

      {/* Nearby Approved Vendors */}
      <section className="w-full px-4 pb-16 sm:px-6 lg:px-10">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-extrabold text-charcoal">Trusted Local Vendors</h2>
            <p className="text-sm text-gray-500">Approved shops ready for pickup and direct enquiries</p>
          </div>
          <Link to="/nearby" className="text-sm font-semibold text-primary hover:underline">
            Open nearby map →
          </Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {vendors.map((vendor) => (
            <VendorCard key={vendor.id} vendor={vendor} />
          ))}
        </div>

        {/* Vendor onboarding CTA */}
        <div className="mt-14 rounded-2xl bg-gradient-to-r from-primary-dark to-primary p-8 sm:p-10 text-white flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xl">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-300 uppercase tracking-wider">
              <ShieldCheck className="h-4 w-4" />
              For Local Shop Owners
            </div>
            <h3 className="text-2xl sm:text-3xl font-extrabold">
              Bring Your Shop Online in Minutes
            </h3>
            <p className="text-sm text-emerald-100/90">
              Register your shop free, manage daily prices &amp; stock using Kannada voice
              commands, respond to customer enquiries, and publish evening clearance offers.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Button asChild variant="secondary" size="lg">
              <Link to="/register/vendor">Register Your Shop</Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white">
              <Link to="/register/customer">Join as Customer</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
