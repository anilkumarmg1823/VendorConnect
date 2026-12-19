import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/states';
import { api, getErrorMessage } from '@/services/api';
import { useAppDispatch } from '@/hooks/useRedux';
import { setUser } from '@/store/authSlice';
import { addToast, setLanguage } from '@/store/uiSlice';
import type { Language } from '@/types';

export function CustomerProfilePage() {
  const dispatch = useAppDispatch();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    language: 'en' as Language,
    address: '',
    city: '',
    state: '',
    pinCode: '',
  });

  useEffect(() => {
    api
      .get('/customers/profile')
      .then((res) => {
        const u = res.data.data;
        setForm({
          name: u.name || '',
          email: u.email || '',
          phone: u.phone || '',
          language: u.language === 'kn' ? 'kn' : 'en',
          address: u.customerProfile?.address || '',
          city: u.customerProfile?.city || '',
          state: u.customerProfile?.state || '',
          pinCode: u.customerProfile?.pinCode || '',
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/customers/profile', {
        name: form.name,
        phone: form.phone,
        language: form.language,
        address: form.address,
        city: form.city,
        state: form.state,
        pinCode: form.pinCode,
      });
      dispatch(setUser(res.data.data));
      dispatch(setLanguage(form.language));
      dispatch(addToast({ title: 'Profile updated!', variant: 'success' }));
    } catch (err) {
      dispatch(addToast({ title: 'Update failed', description: getErrorMessage(err), variant: 'error' }));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading profile..." />;

  return (
    <div className="max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>Customer Profile</CardTitle>
          <CardDescription>Manage your contact information, address, and preferred language.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cp-name">Full Name</Label>
                <Input id="cp-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cp-email">Email (read-only)</Label>
                <Input id="cp-email" value={form.email} disabled className="bg-gray-50" />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cp-phone">Phone Number</Label>
                <Input id="cp-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cp-lang">Language Preference</Label>
                <select
                  id="cp-lang"
                  value={form.language}
                  onChange={(e) => setForm({ ...form, language: e.target.value as Language })}
                  className="flex h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm"
                >
                  <option value="en">English</option>
                  <option value="kn">ಕನ್ನಡ (Kannada)</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cp-addr">Neighborhood Address</Label>
              <Input id="cp-addr" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="cp-city">City</Label>
                <Input id="cp-city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cp-state">State</Label>
                <Input id="cp-state" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cp-pin">PIN Code</Label>
                <Input id="cp-pin" value={form.pinCode} onChange={(e) => setForm({ ...form, pinCode: e.target.value })} />
              </div>
            </div>

            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
