import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Compass, MessageSquare, Scale, Store, Tag } from 'lucide-react';
import { StatCard, LoadingSpinner, ErrorAlert, EmptyState } from '@/components/ui/states';
import { Button } from '@/components/ui/button';
import { api, getErrorMessage } from '@/services/api';
import { useAppSelector } from '@/hooks/useRedux';
import { formatCurrency, formatRelativeTime, formatTimeRemaining, getEnquiryStatusMeta } from '@/lib/utils';
import type { Enquiry, Offer, Vendor } from '@/types';

interface CustomerDashboardData {
  stats: {
    totalEnquiries: number;
    pendingEnquiries: number;
    respondedEnquiries: number;
    closedEnquiries: number;
    activeOffersCount: number;
    approvedVendorsCount: number;
  };
  recentEnquiries: Enquiry[];
  activeOffers: Offer[];
}

export function CustomerDashboardPage() {
  const recentVendorIds = useAppSelector((s) => s.ui.recentVendorIds);
  const [data, setData] = useState<CustomerDashboardData | null>(null);
  const [recentVendors, setRecentVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get('/customers/dashboard')
      .then((res) => setData(res.data.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));

    if (recentVendorIds.length > 0) {
      Promise.all(
        recentVendorIds.slice(0, 3).map((id) =>
          api.get(`/vendors/${id}`).then((r) => r.data.data as Vendor).catch(() => null)
        )
      ).then((results) => setRecentVendors(results.filter(Boolean) as Vendor[]));
    }
  }, [recentVendorIds]);

  if (loading) return <LoadingSpinner label="Loading your dashboard..." />;
  if (error || !data) return <ErrorAlert message={error || 'Failed to load dashboard'} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-charcoal">Customer Dashboard</h1>
          <p className="text-sm text-gray-500">Track enquiries, recently viewed shops, and nearby deals.</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to="/compare?q=Tomato"><Scale className="h-4 w-4" /> Compare Prices</Link>
          </Button>
          <Button asChild size="sm">
            <Link to="/nearby"><Compass className="h-4 w-4" /> Find Nearby Shops</Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="My Enquiries" value={data.stats.totalEnquiries} sublabel={`${data.stats.pendingEnquiries} pending`} icon={<MessageSquare className="h-5 w-5" />} />
        <StatCard label="Vendor Replies" value={data.stats.respondedEnquiries} sublabel="Ready to read" icon={<Clock className="h-5 w-5" />} tone="orange" />
        <StatCard label="Active Offers" value={data.stats.activeOffersCount} sublabel="Ending today" icon={<Tag className="h-5 w-5" />} tone="amber" />
        <StatCard label="Approved Shops" value={data.stats.approvedVendorsCount} sublabel="Open in marketplace" icon={<Store className="h-5 w-5" />} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Enquiries */}
        <div className="rounded-xl border border-emerald-950/10 bg-white p-5 shadow-card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-charcoal">Recent Enquiries</h2>
            <Link to="/customer/enquiries" className="text-xs font-semibold text-primary hover:underline">
              View all →
            </Link>
          </div>
          {data.recentEnquiries.length === 0 ? (
            <EmptyState
              title="No enquiries sent yet"
              description="Visit any shop or product card to ask about stock or bulk pricing."
              action={<Button asChild size="sm"><Link to="/marketplace">Browse Products</Link></Button>}
            />
          ) : (
            <div className="space-y-3">
              {data.recentEnquiries.map((enq) => {
                const st = getEnquiryStatusMeta(enq.status);
                return (
                  <div key={enq.id} className="rounded-lg border border-gray-100 bg-gray-50/70 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-charcoal truncate">
                        {enq.product?.name || enq.subject || 'Shop Enquiry'}
                      </p>
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${st.className}`}>
                        {st.label}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">{enq.vendor?.shopName} • {formatRelativeTime(enq.updatedAt)}</p>
                    <p className="text-xs text-gray-700 mt-1 line-clamp-2">{enq.message}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Active Nearby Offers */}
        <div className="rounded-xl border border-emerald-950/10 bg-white p-5 shadow-card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-charcoal">Active Daily Offers</h2>
            <Link to="/offers" className="text-xs font-semibold text-secondary hover:underline">
              All offers →
            </Link>
          </div>
          {data.activeOffers.length === 0 ? (
            <EmptyState title="No active offers" description="Check back later for evening clearance deals." />
          ) : (
            <div className="space-y-3">
              {data.activeOffers.slice(0, 4).map((offer) => (
                <Link
                  key={offer.id}
                  to={`/vendors/${offer.vendorId}`}
                  className="flex items-center justify-between rounded-lg border border-orange-100 bg-orange-50/40 p-3 hover:bg-orange-50"
                >
                  <div>
                    <p className="text-sm font-bold text-charcoal">{offer.product?.name || offer.title}</p>
                    <p className="text-xs text-gray-500">
                      {offer.vendor?.shopName} • {formatTimeRemaining(offer.expiryTime)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-extrabold text-secondary">{formatCurrency(offer.discountedPrice)}</p>
                    <span className="text-[10px] font-bold text-orange-700">{offer.discountPercentage}% OFF</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recently Viewed Vendors */}
      {recentVendors.length > 0 && (
        <div className="rounded-xl border border-emerald-950/10 bg-white p-5 shadow-card space-y-3">
          <h2 className="text-base font-bold text-charcoal">Recently Viewed Vendors</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {recentVendors.map((v) => (
              <Link
                key={v.id}
                to={`/vendors/${v.id}`}
                className="flex items-center gap-3 rounded-lg border border-gray-200 p-3 hover:border-primary/40 hover:bg-accent/30"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-primary">
                  <Store className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-charcoal">{v.shopName}</p>
                  <p className="truncate text-xs text-gray-500">{v.businessCategory} • {v.city}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
