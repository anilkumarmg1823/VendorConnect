import { useEffect, useState } from 'react';
import { Check, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LoadingSpinner, ErrorAlert } from '@/components/ui/states';
import { api, getErrorMessage } from '@/services/api';
import { useAppDispatch } from '@/hooks/useRedux';
import { addToast } from '@/store/uiSlice';
import type { AvailabilityStatus, Product } from '@/types';

interface DraftRow {
  price: string;
  stockQuantity: string;
  availabilityStatus: AvailabilityStatus;
}

export function VendorAvailabilityPage() {
  const dispatch = useAppDispatch();
  const [products, setProducts] = useState<Product[]>([]);
  const [drafts, setDrafts] = useState<Record<string, DraftRow>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/products/mine');
      const items = res.data.data as Product[];
      setProducts(items);
      const map: Record<string, DraftRow> = {};
      for (const p of items) {
        map[p.id] = {
          price: String(p.price),
          stockQuantity: String(p.stockQuantity),
          availabilityStatus: p.availabilityStatus,
        };
      }
      setDrafts(map);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const saveRow = async (product: Product) => {
    const draft = drafts[product.id];
    if (!draft) return;
    setSavingId(product.id);
    try {
      await api.patch(`/products/${product.id}/availability`, {
        price: Number(draft.price),
        stockQuantity: Number(draft.stockQuantity),
        availabilityStatus: draft.availabilityStatus,
        source: 'MANUAL',
        note: 'Quick daily availability board update',
      });
      dispatch(addToast({ title: `${product.name} updated!`, variant: 'success' }));
    } catch (err) {
      dispatch(addToast({ title: 'Update failed', description: getErrorMessage(err), variant: 'error' }));
    } finally {
      setSavingId(null);
    }
  };

  if (loading) return <LoadingSpinner label="Loading availability board..." />;
  if (error) return <ErrorAlert message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-charcoal">Daily Availability &amp; Price Board</h1>
          <p className="text-sm text-gray-500">
            Quickly update daily prices, stock quantities, and statuses without recreating products. Every change logs to availability history.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={load}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-emerald-950/10 bg-white shadow-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-emerald-50/70 text-xs font-bold uppercase tracking-wider text-primary-dark">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3 w-32">Price (₹)</th>
              <th className="px-4 py-3 w-36">Stock Qty</th>
              <th className="px-4 py-3 w-44">Availability</th>
              <th className="px-4 py-3 text-right w-28">Save</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {products.map((p) => {
              const row = drafts[p.id] ?? {
                price: String(p.price),
                stockQuantity: String(p.stockQuantity),
                availabilityStatus: p.availabilityStatus,
              };
              return (
                <tr key={p.id}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-charcoal">{p.name}</p>
                    <p className="text-xs text-gray-500">
                      Unit: {p.unit} {p.nameKn ? `• ${p.nameKn}` : ''}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <Input
                      type="number"
                      step="0.01"
                      min="0.01"
                      className="h-9"
                      value={row.price}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [p.id]: { ...row, price: e.target.value },
                        }))
                      }
                    />
                  </td>
                  <td className="px-4 py-3">
                    <Input
                      type="number"
                      step="0.1"
                      min="0"
                      className="h-9"
                      value={row.stockQuantity}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [p.id]: { ...row, stockQuantity: e.target.value },
                        }))
                      }
                    />
                  </td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Availability for ${p.name}`}
                      value={row.availabilityStatus}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [p.id]: { ...row, availabilityStatus: e.target.value as AvailabilityStatus },
                        }))
                      }
                      className="h-9 w-full rounded-lg border border-gray-300 bg-white px-2.5 text-sm"
                    >
                      <option value="AVAILABLE">Available</option>
                      <option value="LIMITED_STOCK">Limited Stock</option>
                      <option value="OUT_OF_STOCK">Out of Stock</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" onClick={() => saveRow(p)} disabled={savingId === p.id}>
                      <Check className="h-3.5 w-3.5" />
                      {savingId === p.id ? '...' : 'Update'}
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
