import { useCallback, useEffect, useState } from 'react';
import { Clock, Plus, Power, Tag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Modal } from '@/components/ui/modal';
import { EmptyState, ErrorAlert, LoadingSpinner } from '@/components/ui/states';
import { api, getErrorMessage } from '@/services/api';
import { useAppDispatch } from '@/hooks/useRedux';
import { addToast } from '@/store/uiSlice';
import { formatCurrency, formatTimeRemaining } from '@/lib/utils';
import type { Offer, Product } from '@/types';

function defaultExpiryLocal() {
  const d = new Date(Date.now() + 6 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function VendorOffersPage() {
  const dispatch = useAppDispatch();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    productId: '',
    title: '',
    description: '',
    originalPrice: '',
    discountedPrice: '',
    quantityAvailable: '10',
    expiryTime: defaultExpiryLocal(),
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [offRes, prodRes] = await Promise.all([api.get('/offers/mine'), api.get('/products/mine')]);
      setOffers(offRes.data.data || []);
      const prods = prodRes.data.data || [];
      setProducts(prods);
      if (prods.length > 0 && !form.productId) {
        setForm((prev) => ({
          ...prev,
          productId: prods[0].id,
          originalPrice: String(prods[0].price),
          discountedPrice: String(Math.max(1, Math.round(prods[0].price * 0.75))),
        }));
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [form.productId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleProductPick = (productId: string) => {
    const prod = products.find((p) => p.id === productId);
    setForm((prev) => ({
      ...prev,
      productId,
      originalPrice: prod ? String(prod.price) : prev.originalPrice,
      discountedPrice: prod ? String(Math.max(1, Math.round(prod.price * 0.75))) : prev.discountedPrice,
    }));
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/offers', {
        productId: form.productId,
        title: form.title || undefined,
        description: form.description || undefined,
        originalPrice: Number(form.originalPrice),
        discountedPrice: Number(form.discountedPrice),
        quantityAvailable: Number(form.quantityAvailable),
        expiryTime: new Date(form.expiryTime).toISOString(),
      });
      dispatch(addToast({ title: 'Discount offer published!', variant: 'success' }));
      setModalOpen(false);
      load();
    } catch (err) {
      dispatch(addToast({ title: 'Could not publish offer', description: getErrorMessage(err), variant: 'error' }));
    }
  };

  const handleDeactivate = async (id: string) => {
    try {
      await api.patch(`/offers/${id}/deactivate`);
      dispatch(addToast({ title: 'Offer deactivated', variant: 'info' }));
      load();
    } catch (err) {
      dispatch(addToast({ title: 'Failed', description: getErrorMessage(err), variant: 'error' }));
    }
  };

  const computedPct =
    Number(form.originalPrice) > 0 && Number(form.discountedPrice) > 0
      ? Math.max(0, Math.round(((Number(form.originalPrice) - Number(form.discountedPrice)) / Number(form.originalPrice)) * 100))
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-charcoal">Daily Discount Offers</h1>
          <p className="text-sm text-gray-500">Publish end-of-day clearance deals that automatically expire.</p>
        </div>
        <Button variant="secondary" onClick={() => setModalOpen(true)} disabled={products.length === 0}>
          <Plus className="h-4 w-4" />
          Publish Offer
        </Button>
      </div>

      {error && <ErrorAlert message={error} onRetry={load} />}

      {loading ? (
        <LoadingSpinner label="Loading your offers..." />
      ) : offers.length === 0 ? (
        <EmptyState
          title="No offers created yet"
          description="Publish an end-of-day discount offer to attract nearby customers and reduce spoilage."
          icon={<Tag className="h-6 w-6" />}
          action={<Button variant="secondary" onClick={() => setModalOpen(true)}>Create First Offer</Button>}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {offers.map((offer) => {
            const expiredOrInactive = !offer.isActive || offer.isExpired;
            return (
              <div
                key={offer.id}
                className={`rounded-xl border p-5 shadow-card flex flex-col justify-between ${
                  expiredOrInactive
                    ? 'border-gray-200 bg-gray-50 opacity-75'
                    : 'border-orange-200 bg-white'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${expiredOrInactive ? 'bg-gray-200 text-gray-600' : 'bg-secondary text-white'}`}>
                      {offer.discountPercentage}% OFF
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-600">
                      <Clock className="h-3.5 w-3.5" />
                      {expiredOrInactive ? 'Expired / Inactive' : formatTimeRemaining(offer.expiryTime)}
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-charcoal">{offer.title || offer.product?.name}</h3>
                  <p className="text-xs text-primary font-medium">{offer.product?.name}</p>
                  {offer.description && <p className="mt-1.5 text-xs text-gray-500">{offer.description}</p>}
                  <p className="mt-2 text-xs text-gray-600">Qty Available: {offer.quantityAvailable} {offer.product?.unit}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t pt-3">
                  <div>
                    <span className="text-lg font-extrabold text-secondary">{formatCurrency(offer.discountedPrice)}</span>
                    <span className="ml-1.5 text-xs text-gray-400 line-through">{formatCurrency(offer.originalPrice)}</span>
                  </div>
                  {!expiredOrInactive && (
                    <Button size="sm" variant="outline" onClick={() => handleDeactivate(offer.id)}>
                      <Power className="h-3.5 w-3.5" />
                      Deactivate
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Publish End-of-Day Offer" description="Customers nearby will immediately see this deal until it expires.">
        <form onSubmit={handlePublish} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Select Product</Label>
            <select
              value={form.productId}
              onChange={(e) => handleProductPick(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name} (₹{p.price}/{p.unit})</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label>Offer Title (optional)</Label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Evening Fresh Clearance" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Original (₹)</Label>
              <Input type="number" step="0.01" required value={form.originalPrice} onChange={(e) => setForm({ ...form, originalPrice: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Offer Price (₹)</Label>
              <Input type="number" step="0.01" required value={form.discountedPrice} onChange={(e) => setForm({ ...form, discountedPrice: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Discount</Label>
              <div className="flex h-10 items-center justify-center rounded-lg bg-orange-50 font-extrabold text-secondary border border-orange-200">
                {computedPct}%
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Quantity Available</Label>
              <Input type="number" step="0.5" min="1" required value={form.quantityAvailable} onChange={(e) => setForm({ ...form, quantityAvailable: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Expiry Time</Label>
              <Input type="datetime-local" required value={form.expiryTime} onChange={(e) => setForm({ ...form, expiryTime: e.target.value })} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Short note about freshness or pickup deadline..." />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="secondary">Publish Offer</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
