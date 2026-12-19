import { useEffect, useState } from 'react';
import { Save, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/states';
import { api, getErrorMessage } from '@/services/api';
import { useAppDispatch } from '@/hooks/useRedux';
import { addToast } from '@/store/uiSlice';
import { getVendorStatusMeta, resolveAssetUrl } from '@/lib/utils';
import type { Vendor } from '@/types';

export function VendorProfilePage() {
  const dispatch = useAppDispatch();
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<'logo' | 'image' | null>(null);

  useEffect(() => {
    api
      .get('/vendors/me/profile')
      .then((res) => setVendor(res.data.data))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendor) return;
    setSaving(true);
    try {
      const res = await api.put('/vendors/me/profile', {
        ownerName: vendor.ownerName,
        shopName: vendor.shopName,
        phone: vendor.phone,
        description: vendor.description || '',
        address: vendor.address,
        city: vendor.city,
        state: vendor.state,
        pinCode: vendor.pinCode,
        latitude: Number(vendor.latitude),
        longitude: Number(vendor.longitude),
        businessCategory: vendor.businessCategory,
        openingHours: vendor.openingHours || '',
      });
      setVendor(res.data.data);
      dispatch(addToast({ title: 'Shop profile saved!', variant: 'success' }));
    } catch (err) {
      dispatch(addToast({ title: 'Save failed', description: getErrorMessage(err), variant: 'error' }));
    } finally {
      setSaving(false);
    }
  };

  const handleUpload = async (type: 'logo' | 'image', file?: File) => {
    if (!file) return;
    const formData = new FormData();
    formData.append('image', file);
    setUploading(type);
    try {
      const res = await api.post(`/vendors/me/image?type=${type}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setVendor(res.data.data);
      dispatch(addToast({ title: `Shop ${type} uploaded!`, variant: 'success' }));
    } catch (err) {
      dispatch(addToast({ title: 'Upload failed', description: getErrorMessage(err), variant: 'error' }));
    } finally {
      setUploading(null);
    }
  };

  if (loading || !vendor) return <LoadingSpinner label="Loading shop profile..." />;
  const statusMeta = getVendorStatusMeta(vendor.verificationStatus);

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold text-charcoal">Shop Profile</h1>
          <p className="text-sm text-gray-500">Update your storefront information, coordinates, and images.</p>
        </div>
        <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusMeta.className}`}>
          {statusMeta.label}
        </span>
      </div>

      {/* Image Uploads */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Shop Visuals</CardTitle>
          <CardDescription>Stored securely in local backend storage (`backend/uploads/`). Max 5 MB (JPG/PNG/WEBP).</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Shop Logo</Label>
            <div className="h-28 rounded-xl border border-dashed border-gray-300 bg-gray-50 flex items-center justify-center overflow-hidden">
              {vendor.shopLogo ? (
                <img src={resolveAssetUrl(vendor.shopLogo) || ''} alt="Shop logo" className="h-full w-full object-contain" />
              ) : (
                <span className="text-xs text-gray-400">No logo uploaded</span>
              )}
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-gray-50">
              <Upload className="h-3.5 w-3.5" />
              {uploading === 'logo' ? 'Uploading...' : 'Upload Logo'}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload('logo', e.target.files?.[0])} />
            </label>
          </div>
          <div className="space-y-2">
            <Label>Shop Banner Image</Label>
            <div className="h-28 rounded-xl border border-dashed border-gray-300 bg-gray-50 flex items-center justify-center overflow-hidden">
              {vendor.shopImage ? (
                <img src={resolveAssetUrl(vendor.shopImage) || ''} alt="Shop banner" className="h-full w-full object-cover" />
              ) : (
                <span className="text-xs text-gray-400">No banner uploaded</span>
              )}
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-gray-50">
              <Upload className="h-3.5 w-3.5" />
              {uploading === 'image' ? 'Uploading...' : 'Upload Banner'}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload('image', e.target.files?.[0])} />
            </label>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Store Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Shop Name</Label>
                <Input value={vendor.shopName} onChange={(e) => setVendor({ ...vendor, shopName: e.target.value })} required />
              </div>
              <div className="space-y-1.5">
                <Label>Owner Name</Label>
                <Input value={vendor.ownerName} onChange={(e) => setVendor({ ...vendor, ownerName: e.target.value })} required />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input value={vendor.phone} onChange={(e) => setVendor({ ...vendor, phone: e.target.value })} required />
              </div>
              <div className="space-y-1.5">
                <Label>Opening Hours</Label>
                <Input value={vendor.openingHours || ''} onChange={(e) => setVendor({ ...vendor, openingHours: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea value={vendor.description || ''} onChange={(e) => setVendor({ ...vendor, description: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Address</Label>
              <Input value={vendor.address} onChange={(e) => setVendor({ ...vendor, address: e.target.value })} required />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5"><Label>City</Label><Input value={vendor.city} onChange={(e) => setVendor({ ...vendor, city: e.target.value })} /></div>
              <div className="space-y-1.5"><Label>State</Label><Input value={vendor.state} onChange={(e) => setVendor({ ...vendor, state: e.target.value })} /></div>
              <div className="space-y-1.5"><Label>PIN Code</Label><Input value={vendor.pinCode} onChange={(e) => setVendor({ ...vendor, pinCode: e.target.value })} /></div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5"><Label>Latitude</Label><Input type="number" step="any" value={vendor.latitude} onChange={(e) => setVendor({ ...vendor, latitude: Number(e.target.value) })} /></div>
              <div className="space-y-1.5"><Label>Longitude</Label><Input type="number" step="any" value={vendor.longitude} onChange={(e) => setVendor({ ...vendor, longitude: Number(e.target.value) })} /></div>
            </div>
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Shop Profile'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
