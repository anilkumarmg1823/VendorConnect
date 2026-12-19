import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Store, LogIn, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAppDispatch, useAppSelector } from '@/hooks/useRedux';
import { clearAuthError, loginUser } from '@/store/authSlice';
import { addToast } from '@/store/uiSlice';

const DEMO_ACCOUNTS = [
  { label: 'Customer Demo', email: 'customer1@vendorconnect.local', pass: 'Customer@12345', color: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  { label: 'Vendor Demo', email: 'vendor1@vendorconnect.local', pass: 'Vendor@12345', color: 'bg-orange-50 text-orange-800 border-orange-200' },
  { label: 'Admin Demo', email: 'admin@vendorconnect.local', pass: 'Admin@12345', color: 'bg-slate-50 text-slate-800 border-slate-200' },
];

export function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { loading, error } = useAppSelector((s) => s.auth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    dispatch(clearAuthError());
    const result = await dispatch(loginUser({ email, password }));
    if (loginUser.fulfilled.match(result)) {
      const role = result.payload.user.role;
      dispatch(addToast({ title: `Welcome back, ${result.payload.user.name}!`, variant: 'success' }));
      if (from && !from.startsWith('/login')) {
        navigate(from, { replace: true });
      } else {
        navigate(role === 'ADMIN' ? '/admin' : role === 'VENDOR' ? '/vendor' : '/customer', {
          replace: true,
        });
      }
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md flex-col justify-center px-4 py-12">
      <Card className="shadow-lg">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-white shadow">
            <Store className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl">Sign in to VendorConnect</CardTitle>
          <CardDescription>Access your customer, vendor, or admin portal</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 pt-3">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="login-email">Email Address</Label>
              <Input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="login-password">Password</Label>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              <LogIn className="h-4 w-4" />
              {loading ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <div className="border-t pt-4">
            <p className="text-xs font-semibold text-gray-500 mb-2">
              Quick Demo Credentials (Development Only)
            </p>
            <div className="grid gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.pass);
                  }}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs font-medium hover:opacity-90 ${acc.color}`}
                >
                  <span className="font-bold">{acc.label}</span>
                  <span className="opacity-80">{acc.email}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="text-center text-xs text-gray-500 space-y-1">
            <p>
              New customer?{' '}
              <Link to="/register/customer" className="font-semibold text-primary hover:underline">
                Create customer account
              </Link>
            </p>
            <p>
              Local shop owner?{' '}
              <Link to="/register/vendor" className="font-semibold text-secondary hover:underline">
                Register your shop
              </Link>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
