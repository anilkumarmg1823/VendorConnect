import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit, Package, Plus, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorAlert, LoadingSpinner } from '@/components/ui/states';
import { api, getErrorMessage } from '@/services/api';
import { useAppDispatch } from '@/hooks/useRedux';
import { addToast } from '@/store/uiSlice';
import { formatCurrency, formatRelativeTime, getAvailabilityMeta, resolveAssetUrl } from '@/lib/utils';
import type { Product } from '@/types';

export function VendorProductsPage() {
  const dispatch = useAppDispatch();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/products/mine');
      setProducts(res.data.data || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (product: Product) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/products/${product.id}`);
      dispatch(addToast({ title: 'Product deleted', variant: 'success' }));
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
    } catch (err) {
      dispatch(addToast({ title: 'Delete failed', description: getErrorMessage(err), variant: 'error' }));
    }
  };

  const handleImageUpload = async (productId: string, file?: File) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = await api.post(`/products/${productId}/image`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setProducts((prev) => prev.map((p) => (p.id === productId ? { ...p, image: res.data.data.image } : p)));
      dispatch(addToast({ title: 'Product image updated!', variant: 'success' }));
    } catch (err) {
      dispatch(addToast({ title: 'Upload failed', description: getErrorMessage(err), variant: 'error' }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-charcoal">Product Management</h1>
          <p className="text-sm text-gray-500">Add, edit, upload images, or remove products from your shop.</p>
        </div>
        <Button asChild>
          <Link to="/vendor/products/new">
            <Plus className="h-4 w-4" />
            Add Product
          </Link>
        </Button>
      </div>

      {error && <ErrorAlert message={error} onRetry={load} />}

      {loading ? (
        <LoadingSpinner label="Loading your catalog..." />
      ) : products.length === 0 ? (
        <EmptyState
          title="No products listed yet"
          description="Add your first product so local customers can discover and enquire about your shop."
          icon={<Package className="h-6 w-6" />}
          action={<Button asChild><Link to="/vendor/products/new">Add First Product</Link></Button>}
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-emerald-950/10 bg-white shadow-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-emerald-50/70 text-xs font-bold uppercase tracking-wider text-primary-dark">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Updated</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {products.map((p) => {
                const avail = getAvailabilityMeta(p.availabilityStatus);
                const img = resolveAssetUrl(p.image);
                return (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 shrink-0 rounded-lg bg-accent flex items-center justify-center overflow-hidden">
                          {img ? (
                            <img src={img} alt={p.name} className="h-full w-full object-cover" />
                          ) : (
                            <Package className="h-4 w-4 text-primary" />
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-charcoal">{p.name}</p>
                          {p.nameKn && <p className="font-kannada text-xs text-gray-500">{p.nameKn}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{p.category?.name}</td>
                    <td className="px-4 py-3 font-bold text-primary">
                      {formatCurrency(p.price)} <span className="text-xs font-normal text-gray-500">/{p.unit}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-700">{p.stockQuantity} {p.unit}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${avail.className}`}>
                        {avail.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">{formatRelativeTime(p.updatedAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <label
                          className="cursor-pointer rounded-md border border-gray-300 bg-white p-1.5 text-gray-600 hover:bg-gray-100"
                          title="Upload product image"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleImageUpload(p.id, e.target.files?.[0])}
                          />
                        </label>
                        <Button asChild size="icon" variant="outline" className="h-7 w-7">
                          <Link to={`/vendor/products/${p.id}/edit`} title="Edit product">
                            <Edit className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                        <Button
                          size="icon"
                          variant="outline"
                          className="h-7 w-7 text-red-600 hover:bg-red-50 hover:border-red-200"
                          onClick={() => handleDelete(p)}
                          title="Delete product"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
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
