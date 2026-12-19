import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/states';
import { api, getErrorMessage } from '@/services/api';
import { useAppDispatch } from '@/hooks/useRedux';
import { addToast } from '@/store/uiSlice';
import type { AvailabilityStatus, Category, ProductUnit } from '@/types';

const UNITS: ProductUnit[] = ['kg', 'g', 'liter', 'ml', 'piece', 'dozen', 'bunch', 'pack'];

export function VendorProductFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    nameKn: '',
    description: '',
    categoryId: '',
    unit: 'kg' as ProductUnit,
    price: '',
    stockQuantity: '',
    availabilityStatus: 'AVAILABLE' as AvailabilityStatus,
  });

  useEffect(() => {
    api.get('/categories').then((res) => {
      const cats = res.data.data || [];
      setCategories(cats);
      if (!isEdit && cats.length > 0) {
        setForm((prev) => ({ ...prev, categoryId: prev.categoryId || cats[0].id }));
      }
    });

    if (isEdit && id) {
      api
        .get(`/products/${id}`)
        .then((res) => {
          const p = res.data.data;
          setForm({
            name: p.name,
            nameKn: p.nameKn || '',
            description: p.description || '',
            categoryId: p.categoryId,
            unit: p.unit,
            price: String(p.price),
            stockQuantity: String(p.stockQuantity),
            availabilityStatus: p.availabilityStatus,
          });
        })
        .catch((err) => setError(getErrorMessage(err)))
        .finally(() => setLoading(false));
    }
  }, [id, isEdit]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        name: form.name.trim(),
        nameKn: form.nameKn.trim() || '',
        description: form.description.trim() || '',
        categoryId: form.categoryId,
        unit: form.unit,
        price: Number(form.price),
        stockQuantity: Number(form.stockQuantity),
        availabilityStatus: form.availabilityStatus,
      };

      let savedId = id;
      if (isEdit && id) {
        await api.put(`/products/${id}`, payload);
      } else {
        const res = await api.post('/products', payload);
        savedId = res.data.data.id;
      }

      if (imageFile && savedId) {
        const fd = new FormData();
        fd.append('image', imageFile);
        await api.post(`/products/${savedId}/image`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      dispatch(addToast({ title: isEdit ? 'Product updated!' : 'Product added!', variant: 'success' }));
      navigate('/vendor/products');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading product details..." />;

  return (
    <div className="max-w-2xl space-y-4">
      <Link to="/vendor/products" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
        <ArrowLeft className="h-4 w-4" />
        Back to Products
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>{isEdit ? 'Edit Product' : 'Add New Product'}</CardTitle>
          <CardDescription>Keep product details accurate so nearby customers can compare prices fairly.</CardDescription>
        </CardHeader>
        <CardContent>
          {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="p-name">Product Name (English)</Label>
                <Input id="p-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Tomato" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-name-kn">Product Name (ಕನ್ನಡ optional)</Label>
                <Input id="p-name-kn" className="font-kannada" value={form.nameKn} onChange={(e) => setForm({ ...form, nameKn: e.target.value })} placeholder="ಟೊಮೇಟೊ" />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="p-cat">Category</Label>
                <select
                  id="p-cat"
                  required
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  className="flex h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-unit">Unit of Measurement</Label>
                <select
                  id="p-unit"
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value as ProductUnit })}
                  className="flex h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm"
                >
                  {UNITS.map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="p-price">Price (₹)</Label>
                <Input id="p-price" type="number" step="0.01" min="0.01" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-stock">Stock Quantity</Label>
                <Input id="p-stock" type="number" step="0.1" min="0" required value={form.stockQuantity} onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-status">Availability</Label>
                <select
                  id="p-status"
                  value={form.availabilityStatus}
                  onChange={(e) => setForm({ ...form, availabilityStatus: e.target.value as AvailabilityStatus })}
                  className="flex h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm"
                >
                  <option value="AVAILABLE">Available</option>
                  <option value="LIMITED_STOCK">Limited Stock</option>
                  <option value="OUT_OF_STOCK">Out of Stock</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-desc">Description</Label>
              <Textarea id="p-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Origin, freshness, variety..." />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-img">Product Image (optional, JPG/PNG/WEBP)</Label>
              <Input id="p-img" type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
            </div>

            <div className="flex gap-2 pt-2">
              <Button type="submit" disabled={saving}>
                <Save className="h-4 w-4" />
                {saving ? 'Saving...' : isEdit ? 'Update Product' : 'Create Product'}
              </Button>
              <Button type="button" variant="outline" onClick={() => navigate('/vendor/products')}>
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
