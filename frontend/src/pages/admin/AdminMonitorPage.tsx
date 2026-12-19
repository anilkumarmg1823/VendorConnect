import { useEffect, useState } from 'react';
import { LoadingSpinner, ErrorAlert } from '@/components/ui/states';
import { api, getErrorMessage } from '@/services/api';
import { formatCurrency, formatRelativeTime, getAvailabilityMeta, getEnquiryStatusMeta } from '@/lib/utils';

interface MonitorData {
  products: Array<{
    id: string;
    name: string;
    price: number;
    unit: string;
    availabilityStatus: 'AVAILABLE' | 'LIMITED_STOCK' | 'OUT_OF_STOCK';
    category: { name: string };
    vendor: { shopName: string; verificationStatus: string };
  }>;
  enquiries: Array<{
    id: string;
    message: string;
    status: 'PENDING' | 'RESPONDED' | 'CLOSED';
    createdAt: string;
    customer: { name: string };
    vendor: { shopName: string };
    product?: { name: string } | null;
  }>;
  offers: Array<{
    id: string;
    title?: string;
    originalPrice: number;
    discountedPrice: number;
    discountPercentage: number;
    isActive: boolean;
    expiryTime: string;
    vendor: { shopName: string };
    product: { name: string; unit: string };
  }>;
}

export function AdminMonitorPage() {
  const [data, setData] = useState<MonitorData | null>(null);
  const [tab, setTab] = useState<'products' | 'enquiries' | 'offers'>('products');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/monitor')
      .then((res) => setData(res.data.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading marketplace monitor..." />;
  if (error || !data) return <ErrorAlert message={error || 'Unable to load monitoring data'} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-charcoal">Marketplace Monitor</h1>
        <p className="text-sm text-gray-500">Live visibility across products, customer enquiries, and offers.</p>
      </div>

      <div className="flex gap-2">
        {(['products', 'enquiries', 'offers'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-lg px-4 py-2 text-sm font-bold capitalize transition-colors ${
              tab === t ? 'bg-primary text-white' : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            {t} ({data[t].length})
          </button>
        ))}
      </div>

      {tab === 'products' && (
        <div className="overflow-x-auto rounded-xl border bg-white shadow-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-emerald-50/70 text-xs uppercase text-primary-dark">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Vendor</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.products.map((p) => {
                const st = getAvailabilityMeta(p.availabilityStatus);
                return (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-bold">{p.name}</td>
                    <td className="px-4 py-3 text-gray-600">{p.vendor.shopName}</td>
                    <td className="px-4 py-3 text-gray-600">{p.category.name}</td>
                    <td className="px-4 py-3 font-semibold">{formatCurrency(p.price)}/{p.unit}</td>
                    <td className="px-4 py-3"><span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${st.className}`}>{st.label}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'enquiries' && (
        <div className="space-y-3">
          {data.enquiries.map((e) => {
            const st = getEnquiryStatusMeta(e.status);
            return (
              <div key={e.id} className="rounded-xl border bg-white p-4 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-charcoal">
                    {e.customer.name} → {e.vendor.shopName} {e.product ? `(${e.product.name})` : ''}
                  </p>
                  <p className="text-xs text-gray-600 mt-1">{e.message}</p>
                  <p className="text-[11px] text-gray-400 mt-1">{formatRelativeTime(e.createdAt)}</p>
                </div>
                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold shrink-0 ${st.className}`}>{st.label}</span>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'offers' && (
        <div className="overflow-x-auto rounded-xl border bg-white shadow-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-orange-50/70 text-xs uppercase text-secondary">
              <tr>
                <th className="px-4 py-3">Offer</th>
                <th className="px-4 py-3">Vendor</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Discount</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.offers.map((o) => {
                const active = o.isActive && new Date(o.expiryTime) > new Date();
                return (
                  <tr key={o.id}>
                    <td className="px-4 py-3 font-bold">{o.title || o.product.name}</td>
                    <td className="px-4 py-3 text-gray-600">{o.vendor.shopName}</td>
                    <td className="px-4 py-3">{formatCurrency(o.discountedPrice)} <span className="text-xs text-gray-400 line-through">{formatCurrency(o.originalPrice)}</span></td>
                    <td className="px-4 py-3 font-bold text-secondary">{o.discountPercentage}%</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${active ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-gray-200 bg-gray-100 text-gray-600'}`}>
                        {active ? 'Active' : 'Expired / Inactive'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
