import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  FolderKanban,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Mic,
  Package,
  RefreshCw,
  ShieldCheck,
  Store,
  Tag,
  UserCircle,
  Users,
  X,
  Activity,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/hooks/useRedux';
import { logout, updateUserLanguage } from '@/store/authSlice';
import { setLanguage } from '@/store/uiSlice';
import { LogoutConfirmModal } from '@/components/LogoutConfirmModal';
import { cn } from '@/lib/utils';
import type { Role } from '@/types';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}

const ROLE_NAV: Record<Role, { title: string; items: NavItem[] }> = {
  CUSTOMER: {
    title: 'Customer Portal',
    items: [
      { to: '/customer', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/customer/enquiries', label: 'My Enquiries', icon: MessageSquare },
      { to: '/customer/profile', label: 'Profile', icon: UserCircle },
    ],
  },
  VENDOR: {
    title: 'Vendor Console',
    items: [
      { to: '/vendor', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/vendor/profile', label: 'Shop Profile', icon: Store },
      { to: '/vendor/products', label: 'Products', icon: Package },
      { to: '/vendor/availability', label: 'Daily Availability', icon: RefreshCw },
      { to: '/vendor/voice-assistant', label: 'Kannada Voice', icon: Mic },
      { to: '/vendor/enquiries', label: 'Enquiries', icon: MessageSquare },
      { to: '/vendor/offers', label: 'Discount Offers', icon: Tag },
    ],
  },
  ADMIN: {
    title: 'Admin Governance',
    items: [
      { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/admin/vendors', label: 'Vendor Approvals', icon: ShieldCheck },
      { to: '/admin/users', label: 'Users', icon: Users },
      { to: '/admin/categories', label: 'Categories', icon: FolderKanban },
      { to: '/admin/monitor', label: 'Marketplace Monitor', icon: Activity },
    ],
  },
};

export function DashboardLayout() {
  const { user } = useAppSelector((s) => s.auth);
  const { language } = useAppSelector((s) => s.ui);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  if (!user) return null;
  const config = ROLE_NAV[user.role];

  const handleLogout = () => {
    setLogoutModalOpen(false);
    dispatch(logout());
    navigate('/');
  };

  const toggleLanguage = () => {
    const next = language === 'en' ? 'kn' : 'en';
    dispatch(setLanguage(next));
    dispatch(updateUserLanguage(next));
  };

  return (
    <div className="flex min-h-screen bg-[#f4f7f4]">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[#14532d] text-white transition-transform duration-200 lg:static lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-primary">
              <Store className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-extrabold leading-none">VendorConnect</p>
              <p className="text-[10px] text-emerald-200/80 mt-0.5">{config.title}</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden rounded p-1 text-emerald-100 hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {config.items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-white text-primary-dark shadow-sm'
                    : 'text-emerald-100 hover:bg-white/10 hover:text-white'
                )
              }
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4 space-y-2">
          <Link
            to="/marketplace"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-emerald-100 hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Marketplace
          </Link>
          <button
            type="button"
            onClick={() => setLogoutModalOpen(true)}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-orange-200 hover:bg-white/10"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-emerald-950/10 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-sm font-bold text-charcoal leading-tight">{user.name}</p>
              <p className="text-xs text-gray-500">
                {user.role === 'VENDOR' && user.vendor ? user.vendor.shopName : user.email}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLanguage}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs font-semibold text-charcoal hover:bg-accent"
            >
              <Globe className="h-3.5 w-3.5 text-primary" />
              {language === 'en' ? 'ಕನ್ನಡ' : 'English'}
            </button>
            <span className="hidden sm:inline-flex rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-primary-dark">
              {user.role}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <LogoutConfirmModal
        open={logoutModalOpen}
        onCancel={() => setLogoutModalOpen(false)}
        onConfirm={handleLogout}
      />
    </div>
  );
}
