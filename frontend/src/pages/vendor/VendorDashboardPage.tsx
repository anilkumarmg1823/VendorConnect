import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, MessageSquare, Mic, Package, Plus, Tag } from 'lucide-react';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { StatCard, LoadingSpinner, ErrorAlert } from '@/components/ui/states';
import { Button } from '@/components/ui/button';
import { api, getErrorMessage } from '@/services/api';
import { formatRelativeTime, getEnquiryStatusMeta, getVendorStatusMeta } from '@/lib/utils';
import type { Enquiry, Vendor } from '@/types';

interface VendorDashboardData {
  vendor: Vendor;
  stats: {
    totalProducts: number;
    availableProducts: number;
    limitedStockProducts: number;
    outOfStockProducts: number;
    totalEnquiries: number;
    pendingEnquiries: number;
    respondedEnquiries: number;
    activeOffers: number;
    expiredOffers: number;
  };
  availabilityBreakdown: Array<{ name: string; value: number; color: string }>;
  offerBreakdown: Array<{ name: string; value: number; color: string }>;
  recentEnquiries: Enquiry[];
  recentUpdates: Array<{
    id: string;
    newPrice: number;
    newQuantity: number;
    newStatus: string;
    source: string;
    note?: string;
    createdAt: string;
    product: { name: string; unit: string };
  }>;
}

export function VendorDashboardPage() {
  const [data, setData] = useState<VendorDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/vendors/me/dashboard')
      .then((res) => setData(res.data.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading vendor analytics..." />;
  if (error || !data) return <ErrorAlert message={error || 'Unable to load dashboard'} />;

  const statusMeta = getVendorStatusMeta(data.vendor.verificationStatus);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold text-charcoal">{data.vendor.shopName}</h1>
            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.className}`}>
              {statusMeta.label}
            </span>
          </div>
          <p className="text-sm text-gray-500">Live shop performance, inventory health, and voice updates.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="secondary" size="sm">
            <Link to="/vendor/voice-assistant"><Mic className="h-4 w-4" /> Kannada Voice</Link>
          </Button>
          <Button asChild size="sm">
            <Link to="/vendor/products/new"><Plus className="h-4 w-4" /> Add Product</Link>
          </Button>
        </div>
      </div>

      {data.vendor.verificationStatus !== 'APPROVED' && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertCircle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
          <div>
            <p className="font-bold">
              Shop Status: {data.vendor.verificationStatus}
            </p>
            <p className="mt-0.5">
              {data.vendor.verificationStatus === 'PENDING'
                ? 'Your shop is waiting for admin verification. You can prepare your product catalog now, and it will go live publicly once approved.'
                : `Rejection reason: ${data.vendor.rejectionReason || 'Contact marketplace admin for details.'}`}
            </p>
          </div>
        </div>
      )}

      {/* Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Products" value={data.stats.totalProducts} sublabel={`${data.stats.availableProducts} available`} icon={<Package className="h-5 w-5" />} />
        <StatCard label="Low / Out of Stock" value={data.stats.limitedStockProducts + data.stats.outOfStockProducts} sublabel={`${data.stats.outOfStockProducts} out of stock`} icon={<AlertCircle className="h-5 w-5" />} tone="amber" />
        <StatCard label="Enquiries" value={data.stats.totalEnquiries} sublabel={`${data.stats.pendingEnquiries} awaiting reply`} icon={<MessageSquare className="h-5 w-5" />} tone="orange" />
        <StatCard label="Active Offers" value={data.stats.activeOffers} sublabel={`${data.stats.expiredOffers} expired/inactive`} icon={<Tag className="h-5 w-5" />} />
      </div>

      {/* Recharts Analytics */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-emerald-950/10 bg-white p-5 shadow-card">
          <h2 className="text-base font-bold text-charcoal mb-4">Inventory Availability Breakdown</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.availabilityBreakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {data.availabilityBreakdown.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 text-xs font-medium text-gray-600">
            {data.availabilityBreakdown.map((item) => (
              <span key={item.name} className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                {item.name}: {item.value}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-emerald-950/10 bg-white p-5 shadow-card">
          <h2 className="text-base font-bold text-charcoal mb-4">Offers Summary</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.offerBreakdown}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {data.offerBreakdown.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Enquiries + Availability History */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-emerald-950/10 bg-white p-5 shadow-card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-charcoal">Recent Customer Enquiries</h2>
            <Link to="/vendor/enquiries" className="text-xs font-semibold text-primary hover:underline">
              Manage all →
            </Link>
          </div>
          {data.recentEnquiries.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500">No enquiries received yet.</p>
          ) : (
            data.recentEnquiries.map((e) => {
              const st = getEnquiryStatusMeta(e.status);
              return (
                <div key={e.id} className="rounded-lg border border-gray-100 bg-gray-50 p-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-charcoal">{e.customer?.name}</span>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${st.className}`}>
                      {st.label}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 mt-1 line-clamp-2">{e.message}</p>
                  <p className="text-[11px] text-gray-400 mt-1">{formatRelativeTime(e.createdAt)}</p>
                </div>
              );
            })
          )}
        </div>

        <div className="rounded-xl border border-emerald-950/10 bg-white p-5 shadow-card space-y-3">
          <h2 className="text-base font-bold text-charcoal">Recent Stock &amp; Price History</h2>
          {data.recentUpdates.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500">No availability changes logged yet.</p>
          ) : (
            data.recentUpdates.map((u) => (
              <div key={u.id} className="flex items-start justify-between gap-3 rounded-lg border border-gray-100 p-3 text-xs">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="font-bold text-charcoal">{u.product.name}</p>
                    <p className="text-gray-600">
                      ₹{u.newPrice} • {u.newQuantity} {u.product.unit} • {u.newStatus}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="rounded bg-accent px-1.5 py-0.5 text-[10px] font-bold text-primary-dark">
                    {u.source}
                  </span>
                  <p className="mt-1 text-[10px] text-gray-400">{formatRelativeTime(u.createdAt)}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
