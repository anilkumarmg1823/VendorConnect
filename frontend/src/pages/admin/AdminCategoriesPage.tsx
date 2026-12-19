import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/states';
import { api, getErrorMessage } from '@/services/api';
import { useAppDispatch } from '@/hooks/useRedux';
import { addToast } from '@/store/uiSlice';
import type { Category } from '@/types';

export function AdminCategoriesPage() {
  const dispatch = useAppDispatch();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', nameKn: '', description: '' });

  const load = () => {
    setLoading(true);
    api
      .get('/categories?includeInactive=true')
      .then((res) => setCategories(res.data.data || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/categories', form);
      setForm({ name: '', nameKn: '', description: '' });
      dispatch(addToast({ title: 'Category created!', variant: 'success' }));
      load();
    } catch (err) {
      dispatch(addToast({ title: 'Failed', description: getErrorMessage(err), variant: 'error' }));
    }
  };

  const handleDelete = async (cat: Category) => {
    try {
      await api.delete(`/categories/${cat.id}`);
      dispatch(addToast({ title: `Deleted "${cat.name}"`, variant: 'success' }));
      load();
    } catch (err) {
      dispatch(addToast({ title: 'Cannot delete', description: getErrorMessage(err), variant: 'error' }));
    }
  };

  if (loading) return <LoadingSpinner label="Loading categories..." />;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold text-charcoal">Category Management</h1>
        <p className="text-sm text-gray-500">Organize products across bilingual English and Kannada categories.</p>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Add Product Category</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="grid gap-3 sm:grid-cols-4 items-end">
            <div className="space-y-1"><Label>Name (English)</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Organic Honey" /></div>
            <div className="space-y-1"><Label>Name (ಕನ್ನಡ)</Label><Input className="font-kannada" value={form.nameKn} onChange={(e) => setForm({ ...form, nameKn: e.target.value })} placeholder="ಸಾವಯವ ಜೇನು" /></div>
            <div className="space-y-1"><Label>Description</Label><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Optional description" /></div>
            <Button type="submit"><Plus className="h-4 w-4" /> Add</Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        {categories.map((cat) => (
          <div key={cat.id} className="flex items-center justify-between rounded-xl border border-emerald-950/10 bg-white p-4 shadow-card">
            <div>
              <p className="font-bold text-charcoal">{cat.name}</p>
              {cat.nameKn && <p className="font-kannada text-xs text-gray-500">{cat.nameKn}</p>}
              <p className="text-xs text-gray-500 mt-1">{cat._count?.products ?? 0} linked product(s)</p>
            </div>
            <Button
              size="icon"
              variant="outline"
              className="h-8 w-8 text-red-600 hover:bg-red-50"
              onClick={() => handleDelete(cat)}
              title="Delete category"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
