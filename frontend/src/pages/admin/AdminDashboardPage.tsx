import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Package, ShieldCheck, Store, Tag, Users } from 'lucide-react';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { StatCard, LoadingSpinner, ErrorAlert } from '@/components/ui/states';
import { Button } from '@/components/ui/button';
import { api, getErrorMessage } from '@/services/api';
import { getVendorStatusMeta } from '@/lib/utils';
import type { Vendor } from '@/types';

interface AdminDashboardData {
  stats: {
    totalCustomers: number;
    totalVendors: number;
    pendingVendors: number;
    approvedVendors: number;
    rejectedVendors: number;
    totalProducts: number;
    totalCategories: number;
    totalEnquiries: number;
    pendingEnquiries: number;
    activeOffers: number;
    expiredOffers: number;
  };
  vendorStatusChart: Array<{ name: string; value: number; color: string }>;
  categoryChart: Array<{ name: string; products: number }>;
  recentVendors: Vendor[];
}

export function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setData(res.data.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading platform analytics..." />;
  if (error || !data) return <ErrorAlert message={error || 'Unable to load admin dashboard'} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-charcoal">Admin Marketplace Dashboard</h1>
          <p className="text-sm text-gray-500">Platform overview, vendor approvals, and category insights.</p>
        </div>
        {data.stats.pendingVendors > 0 && (
          <Button asChild variant="secondary">
            <Link to="/admin/vendors">
              <ShieldCheck className="h-4 w-4" />
              Review {data.stats.pendingVendors} Pending Vendor(s)
            </Link>
          </Button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Customers" value={data.stats.totalCustomers} icon={<Users className="h-5 w-5" />} />
        <StatCard label="Vendors" value={data.stats.totalVendors} sublabel={`${data.stats.approvedVendors} approved • ${data.stats.pendingVendors} pending`} icon={<Store className="h-5 w-5" />} tone="orange" />
        <StatCard label="Products" value={data.stats.totalProducts} sublabel={`Across ${data.stats.totalCategories} categories`} icon={<Package className="h-5 w-5" />} />
        <StatCard label="Enquiries / Offers" value={`${data.stats.totalEnquiries} / ${data.stats.activeOffers}`} sublabel={`${data.stats.pendingEnquiries} open enquiries`} icon={<Tag className="h-5 w-5" />} tone="amber" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-emerald-950/10 bg-white p-5 shadow-card">
          <h2 className="text-base font-bold text-charcoal mb-4">Vendor Verification Status</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.vendorStatusChart} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={4}>
                  {data.vendorStatusChart.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 text-xs font-medium text-gray-600">
            {data.vendorStatusChart.map((s) => (
              <span key={s.name} className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                {s.name}: {s.value}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-emerald-950/10 bg-white p-5 shadow-card">
          <h2 className="text-base font-bold text-charcoal mb-4">Products per Category</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.categoryChart}>
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="products" fill="#166534" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-emerald-950/10 bg-white p-5 shadow-card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-charcoal flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-primary" />
            Recent Vendor Registrations
          </h2>
          <Link to="/admin/vendors" className="text-xs font-semibold text-primary hover:underline">
            Manage all →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b text-xs uppercase text-gray-500">
              <tr>
                <th className="py-2 pr-4">Shop</th>
                <th className="py-2 pr-4">Owner</th>
                <th className="py-2 pr-4">City</th>
                <th className="py-2 pr-4">Products</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.recentVendors.map((v) => {
                const st = getVendorStatusMeta(v.verificationStatus);
                return (
                  <tr key={v.id}>
                    <td className="py-2.5 pr-4 font-bold text-charcoal">{v.shopName}</td>
                    <td className="py-2.5 pr-4 text-gray-600">{v.ownerName}</td>
                    <td className="py-2.5 pr-4 text-gray-600">{v.city}</td>
                    <td className="py-2.5 pr-4">{v._count?.products ?? 0}</td>
                    <td className="py-2.5">
                      <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${st.className}`}>
                        {st.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
