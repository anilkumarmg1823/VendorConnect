import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { api, getErrorMessage } from '@/services/api';
import { useAppDispatch } from '@/hooks/useRedux';
import { setCredentials } from '@/store/authSlice';
import { addToast } from '@/store/uiSlice';

const schema = z.object({
  name: z.string().min(2, 'Full name is required'),
  email: z.string().email('Valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  phone: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  pinCode: z.string().optional(),
  language: z.enum(['en', 'kn']).default('en'),
});

type FormValues = z.infer<typeof schema>;

export function RegisterCustomerPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { state: 'Karnataka', language: 'en' },
  });

  const onSubmit = async (values: FormValues) => {
    setServerError('');
    try {
      const res = await api.post('/auth/register/customer', values);
      dispatch(setCredentials(res.data.data));
      dispatch(addToast({ title: 'Account created!', description: 'Welcome to VendorConnect.', variant: 'success' }));
      navigate('/customer');
    } catch (err) {
      setServerError(getErrorMessage(err));
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <Card className="shadow-lg">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-primary">
            <UserPlus className="h-5 w-5" />
          </div>
          <CardTitle className="text-2xl">Customer Registration</CardTitle>
          <CardDescription>Discover nearby vendors, compare prices, and claim daily offers</CardDescription>
        </CardHeader>
        <CardContent>
          {serverError && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {serverError}
            </div>
          )}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="cust-name">Full Name</Label>
              <Input id="cust-name" {...register('name')} placeholder="Priya Nair" />
              {errors.name && <p className="text-xs text-red-600">{errors.name.message}</p>}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cust-email">Email</Label>
                <Input id="cust-email" type="email" {...register('email')} placeholder="priya@example.com" />
                {errors.email && <p className="text-xs text-red-600">{errors.email.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cust-phone">Phone (optional)</Label>
                <Input id="cust-phone" {...register('phone')} placeholder="+91-9876543210" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cust-password">Password</Label>
              <Input id="cust-password" type="password" {...register('password')} placeholder="Minimum 6 characters" />
              {errors.password && <p className="text-xs text-red-600">{errors.password.message}</p>}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="cust-city">City</Label>
                <Input id="cust-city" {...register('city')} placeholder="Bengaluru" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cust-state">State</Label>
                <Input id="cust-state" {...register('state')} placeholder="Karnataka" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cust-pin">PIN Code</Label>
                <Input id="cust-pin" {...register('pinCode')} placeholder="560004" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cust-lang">Preferred Language</Label>
              <select
                id="cust-lang"
                {...register('language')}
                className="flex h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm"
              >
                <option value="en">English</option>
                <option value="kn">ಕನ್ನಡ (Kannada)</option>
              </select>
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
              {isSubmitting ? 'Creating account...' : 'Create Customer Account'}
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-gray-500">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-primary hover:underline">Sign In</Link>
            {' • '}
            <Link to="/register/vendor" className="font-semibold text-secondary hover:underline">Register as Vendor</Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
