import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, MapPin, MessageSquare, Phone, Store, Tag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ProductCard } from '@/components/ProductCard';
import { VendorMap } from '@/components/VendorMap';
import { EnquiryModal } from '@/components/EnquiryModal';
import { ErrorAlert, LoadingSpinner } from '@/components/ui/states';
import { api, getErrorMessage } from '@/services/api';
import { useAppDispatch, useAppSelector } from '@/hooks/useRedux';
import { recordVendorView } from '@/store/uiSlice';
import { getVendorImageUrl } from '@/lib/images';
import { formatCurrency, formatDistance, formatTimeRemaining } from '@/lib/utils';
import type { Product, Vendor } from '@/types';

export function VendorDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const { lat, lng } = useAppSelector((s) => s.location);
  const { language } = useAppSelector((s) => s.ui);

  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError('');
    api
      .get(`/vendors/${id}`, { params: lat && lng ? { lat, lng } : {} })
      .then((res) => {
        setVendor(res.data.data);
        dispatch(recordVendorView(id));
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id, lat, lng, dispatch]);

  if (loading) return <LoadingSpinner label="Loading vendor shop..." className="min-h-[60vh]" />;
  if (error || !vendor) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 space-y-4">
        <ErrorAlert message={error || 'Vendor not found'} />
        <Button asChild variant="outline">
          <Link to="/marketplace"><ArrowLeft className="h-4 w-4" /> Back to Marketplace</Link>
        </Button>
      </div>
    );
  }

  const bannerUrl = getVendorImageUrl(vendor);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <Link to="/nearby" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
        <ArrowLeft className="h-4 w-4" />
        Back to Nearby Vendors
      </Link>

      {/* Shop Header */}
      <div className="overflow-hidden rounded-2xl border border-emerald-950/10 bg-white shadow-card">
        <div className="relative h-56 bg-gradient-to-r from-primary-dark via-primary to-emerald-600">
          <img src={bannerUrl} alt={vendor.shopName} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
          <div className="absolute bottom-5 left-6 right-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-white">
            <div className="flex items-end gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-white text-primary shadow-lg">
                <Store className="h-7 w-7" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl sm:text-3xl font-extrabold">{vendor.shopName}</h1>
                  <Badge className="bg-emerald-500 text-white border-none">{vendor.businessCategory}</Badge>
                </div>
                <p className="text-sm text-emerald-100">Operated by {vendor.ownerName}</p>
              </div>
            </div>
            <Button
              variant="secondary"
              onClick={() => {
                setSelectedProduct(null);
                setEnquiryOpen(true);
              }}
            >
              <MessageSquare className="h-4 w-4" />
              Message Shop
            </Button>
          </div>
        </div>

        <div className="grid gap-6 p-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-3">
            <p className="text-sm text-gray-700 leading-relaxed">
              {vendor.description || 'Local neighborhood shop offering fresh everyday essentials.'}
            </p>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-600 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-primary" />
                {vendor.address}, {vendor.city}, {vendor.state} — {vendor.pinCode}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-4 w-4 text-primary" />
                {vendor.phone}
              </span>
              {vendor.openingHours && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-primary" />
                  {vendor.openingHours}
                </span>
              )}
              {vendor.distanceKm !== null && vendor.distanceKm !== undefined && (
                <span className="inline-flex items-center gap-1 font-semibold text-secondary">
                  {formatDistance(vendor.distanceKm)} away
                </span>
              )}
            </div>
          </div>

          <VendorMap
            center={[vendor.latitude, vendor.longitude]}
            vendors={[vendor]}
            heightClass="h-48"
          />
        </div>
      </div>

      {/* Active Offers */}
      {vendor.offers && vendor.offers.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-charcoal flex items-center gap-2">
            <Tag className="h-5 w-5 text-secondary" />
            Active Daily Discount Offers
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {vendor.offers.map((offer) => (
              <div key={offer.id} className="rounded-xl border border-orange-200 bg-orange-50/60 p-4">
                <div className="flex justify-between items-center">
                  <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-bold text-white">
                    {offer.discountPercentage}% OFF
                  </span>
                  <span className="text-xs font-medium text-amber-800">
                    {formatTimeRemaining(offer.expiryTime)}
                  </span>
                </div>
                <p className="mt-2 font-bold text-charcoal">{offer.product?.name || offer.title}</p>
                <p className="text-sm text-secondary font-extrabold mt-1">
                  {formatCurrency(offer.discountedPrice)}{' '}
                  <span className="text-xs font-normal text-gray-500 line-through">
                    {formatCurrency(offer.originalPrice)}
                  </span>
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Product Catalog */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-charcoal">
          Available Products ({vendor.products?.length ?? 0})
        </h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {(vendor.products || []).map((product) => (
            <ProductCard
              key={product.id}
              product={{ ...product, vendor }}
              language={language}
              onEnquire={(p) => {
                setSelectedProduct(p);
                setEnquiryOpen(true);
              }}
            />
          ))}
        </div>
      </section>

      <EnquiryModal
        open={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        vendorId={vendor.id}
        vendorName={vendor.shopName}
        product={selectedProduct}
      />
    </div>
  );
}
