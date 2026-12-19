import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MapPin, Store } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { api, getErrorMessage } from '@/services/api';
import { useAppDispatch } from '@/hooks/useRedux';
import { setCredentials } from '@/store/authSlice';
import { addToast } from '@/store/uiSlice';

const schema = z.object({
  ownerName: z.string().min(2, 'Owner name is required'),
  shopName: z.string().min(2, 'Shop name is required'),
  email: z.string().email('Valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  phone: z.string().min(7, 'Phone number is required'),
  businessCategory: z.string().min(2, 'Category is required'),
  description: z.string().optional(),
  address: z.string().min(5, 'Full address is required'),
  city: z.string().min(2, 'City is required'),
  state: z.string().min(2, 'State is required'),
  pinCode: z.string().min(4, 'PIN code is required'),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  openingHours: z.string().optional(),
  language: z.enum(['en', 'kn']).default('en'),
});

type FormValues = z.infer<typeof schema>;

export function RegisterVendorPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');
  const [geoLoading, setGeoLoading] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      city: 'Bengaluru',
      state: 'Karnataka',
      latitude: 12.95,
      longitude: 77.58,
      businessCategory: 'Vegetables',
      openingHours: '07:00 AM - 09:00 PM',
      language: 'en',
    },
  });

  const detectLocation = () => {
    if (!navigator.geolocation) {
      dispatch(addToast({ title: 'Geolocation unavailable', description: 'Please enter latitude and longitude manually.', variant: 'info' }));
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setValue('latitude', Number(pos.coords.latitude.toFixed(5)));
        setValue('longitude', Number(pos.coords.longitude.toFixed(5)));
        setGeoLoading(false);
        dispatch(addToast({ title: 'Coordinates captured!', variant: 'success' }));
      },
      () => {
        setGeoLoading(false);
        dispatch(addToast({ title: 'Location permission denied', description: 'Enter shop coordinates manually.', variant: 'info' }));
      }
    );
  };

  const onSubmit = async (values: FormValues) => {
    setServerError('');
    try {
      const res = await api.post('/auth/register/vendor', values);
      dispatch(setCredentials(res.data.data));
      dispatch(
        addToast({
          title: 'Vendor registration submitted!',
          description: 'Your shop is pending admin approval before appearing publicly.',
          variant: 'success',
        })
      );
      navigate('/vendor');
    } catch (err) {
      setServerError(getErrorMessage(err));
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Card className="shadow-lg">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-orange-100 text-secondary">
            <Store className="h-5 w-5" />
          </div>
          <CardTitle className="text-2xl">Vendor Shop Registration</CardTitle>
          <CardDescription>
            Register your local shop. Once approved by an admin, customers nearby can discover you.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {serverError && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="v-owner">Owner Name</Label>
                <Input id="v-owner" {...register('ownerName')} placeholder="Ramesh Gowda" />
                {errors.ownerName && <p className="text-xs text-red-600">{errors.ownerName.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="v-shop">Shop Name</Label>
                <Input id="v-shop" {...register('shopName')} placeholder="Kaveri Fresh Greens" />
                {errors.shopName && <p className="text-xs text-red-600">{errors.shopName.message}</p>}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="v-email">Email</Label>
                <Input id="v-email" type="email" {...register('email')} placeholder="shop@example.com" />
                {errors.email && <p className="text-xs text-red-600">{errors.email.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="v-phone">Phone Number</Label>
                <Input id="v-phone" {...register('phone')} placeholder="+91-9800000101" />
                {errors.phone && <p className="text-xs text-red-600">{errors.phone.message}</p>}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="v-password">Password</Label>
                <Input id="v-password" type="password" {...register('password')} placeholder="Minimum 6 characters" />
                {errors.password && <p className="text-xs text-red-600">{errors.password.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="v-cat">Business Category</Label>
                <select
                  id="v-cat"
                  {...register('businessCategory')}
                  className="flex h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm"
                >
                  <option value="Vegetables">Vegetables</option>
                  <option value="Fruits">Fruits</option>
                  <option value="Dairy">Dairy</option>
                  <option value="Grains & Pulses">Grains &amp; Pulses</option>
                  <option value="Bakery & Snacks">Bakery &amp; Snacks</option>
                  <option value="Spices & Oils">Spices &amp; Oils</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="v-desc">Shop Description</Label>
              <Textarea id="v-desc" {...register('description')} placeholder="Tell customers what makes your shop special..." />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="v-address">Street Address</Label>
              <Input id="v-address" {...register('address')} placeholder="12, Main Market Road" />
              {errors.address && <p className="text-xs text-red-600">{errors.address.message}</p>}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="v-city">City</Label>
                <Input id="v-city" {...register('city')} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="v-state">State</Label>
                <Input id="v-state" {...register('state')} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="v-pin">PIN Code</Label>
                <Input id="v-pin" {...register('pinCode')} placeholder="560004" />
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-primary-dark">Shop GPS Coordinates</span>
                <Button type="button" size="sm" variant="outline" onClick={detectLocation} disabled={geoLoading}>
                  <MapPin className="h-3.5 w-3.5" />
                  {geoLoading ? 'Detecting...' : 'Use Current GPS'}
                </Button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="v-lat">Latitude</Label>
                  <Input id="v-lat" type="number" step="any" {...register('latitude')} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="v-lng">Longitude</Label>
                  <Input id="v-lng" type="number" step="any" {...register('longitude')} />
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="v-hours">Opening Hours</Label>
                <Input id="v-hours" {...register('openingHours')} placeholder="07:00 AM - 09:00 PM" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="v-lang">Preferred Language</Label>
                <select
                  id="v-lang"
                  {...register('language')}
                  className="flex h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm"
                >
                  <option value="en">English</option>
                  <option value="kn">ಕನ್ನಡ (Kannada)</option>
                </select>
              </div>
            </div>

            <Button type="submit" variant="secondary" size="lg" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Submitting registration...' : 'Submit Shop for Approval'}
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-gray-500">
            Already have a vendor account?{' '}
            <Link to="/login" className="font-semibold text-primary hover:underline">Sign In</Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
