import { useCallback, useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Label } from '@/components/ui/label';
import { ErrorAlert, LoadingSpinner } from '@/components/ui/states';
import { api, getErrorMessage } from '@/services/api';
import { useAppDispatch } from '@/hooks/useRedux';
import { addToast } from '@/store/uiSlice';
import { getVendorStatusMeta } from '@/lib/utils';
import type { Vendor } from '@/types';

export function AdminVendorsPage() {
  const dispatch = useAppDispatch();
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rejectVendor, setRejectVendor] = useState<Vendor | null>(null);
  const [reason, setReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/vendors', { params: filter ? { status: filter } : {} });
      setVendors(res.data.data || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  const approve = async (vendor: Vendor) => {
    try {
      await api.patch(`/admin/vendors/${vendor.id}/approval`, { status: 'APPROVED' });
      dispatch(addToast({ title: `${vendor.shopName} approved!`, variant: 'success' }));
      load();
    } catch (err) {
      dispatch(addToast({ title: 'Approval failed', description: getErrorMessage(err), variant: 'error' }));
    }
  };

  const confirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectVendor || !reason.trim()) return;
    try {
      await api.patch(`/admin/vendors/${rejectVendor.id}/approval`, {
        status: 'REJECTED',
        rejectionReason: reason.trim(),
      });
      dispatch(addToast({ title: `${rejectVendor.shopName} rejected`, variant: 'info' }));
      setRejectVendor(null);
      setReason('');
      load();
    } catch (err) {
      dispatch(addToast({ title: 'Action failed', description: getErrorMessage(err), variant: 'error' }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-charcoal">Vendor Approvals</h1>
          <p className="text-sm text-gray-500">Only approved vendors appear publicly in VendorConnect.</p>
        </div>
        <select
          aria-label="Filter vendor status"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="h-9 rounded-lg border border-gray-300 bg-white px-3 text-sm"
        >
          <option value="">All Vendors</option>
          <option value="PENDING">Pending Review</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      {error && <ErrorAlert message={error} onRetry={load} />}

      {loading ? (
        <LoadingSpinner label="Loading vendors..." />
      ) : (
        <div className="space-y-4">
          {vendors.map((v) => {
            const st = getVendorStatusMeta(v.verificationStatus);
            return (
              <div key={v.id} className="rounded-xl border border-emerald-950/10 bg-white p-5 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-charcoal">{v.shopName}</h3>
                    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${st.className}`}>
                      {st.label}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">{v.ownerName} • {v.businessCategory} • {v.email} • {v.phone}</p>
                  <p className="text-xs text-gray-500">{v.address}, {v.city}, {v.state} — {v.pinCode}</p>
                  {v.rejectionReason && (
                    <p className="text-xs font-medium text-red-700">Rejection reason: {v.rejectionReason}</p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  {v.verificationStatus !== 'APPROVED' && (
                    <Button size="sm" onClick={() => approve(v)}>
                      <Check className="h-4 w-4" />
                      Approve
                    </Button>
                  )}
                  {v.verificationStatus !== 'REJECTED' && (
                    <Button size="sm" variant="destructive" onClick={() => { setRejectVendor(v); setReason(''); }}>
                      <X className="h-4 w-4" />
                      Reject
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={Boolean(rejectVendor)} onClose={() => setRejectVendor(null)} title={`Reject ${rejectVendor?.shopName || ''}`} description="Provide a clear reason so the vendor knows what to fix.">
        <form onSubmit={confirmReject} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="rej-reason">Rejection Reason</Label>
            <Input id="rej-reason" required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g., Incomplete shop address or contact verification" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setRejectVendor(null)}>Cancel</Button>
            <Button type="submit" variant="destructive">Confirm Rejection</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
