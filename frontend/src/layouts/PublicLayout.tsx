import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  Compass,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Scale,
  ShoppingBag,
  Store,
  Tag,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAppDispatch, useAppSelector } from '@/hooks/useRedux';
import { logout, updateUserLanguage } from '@/store/authSlice';
import { setLanguage } from '@/store/uiSlice';
import { t } from '@/lib/i18n';
import { api } from '@/services/api';
import { LogoutConfirmModal } from '@/components/LogoutConfirmModal';
import type { NotificationItem } from '@/types';

export function PublicLayout() {
  const { user } = useAppSelector((s) => s.auth);
  const { language } = useAppSelector((s) => s.ui);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    api
      .get('/notifications')
      .then((res) => {
        setNotifications(res.data.data.notifications || []);
        setUnreadCount(res.data.data.unreadCount || 0);
      })
      .catch(() => {});
  }, [user]);

  const toggleLanguage = () => {
    const next = language === 'en' ? 'kn' : 'en';
    dispatch(setLanguage(next));
    if (user) {
      dispatch(updateUserLanguage(next));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const handleLogout = () => {
    setLogoutModalOpen(false);
    setMenuOpen(false);
    dispatch(logout());
    navigate('/');
  };

  const dashboardHref =
    user?.role === 'ADMIN' ? '/admin' : user?.role === 'VENDOR' ? '/vendor' : '/customer';

  const navItems = [
    { to: '/marketplace', label: t(language, 'navMarketplace'), icon: ShoppingBag },
    { to: '/nearby', label: t(language, 'navNearby'), icon: Compass },
    { to: '/compare', label: t(language, 'navCompare'), icon: Scale },
    { to: '/offers', label: t(language, 'navOffers'), icon: Tag },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#f8faf8]">
      <header className="sticky top-0 z-40 border-b border-emerald-950/10 bg-white/95 backdrop-blur">
        <div className="flex h-16 w-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <Link to="/" className="flex items-center gap-2.5 shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
              <Store className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <span className="text-lg font-extrabold tracking-tight text-primary-dark">
                {t(language, 'brand')}
              </span>
              <span className="hidden sm:block text-[10px] font-medium text-gray-500">
                Local Marketplace
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-accent text-primary-dark'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-charcoal'
                  }`
                }
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLanguage}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs font-semibold text-charcoal hover:bg-accent"
              title="Switch language between English and Kannada"
            >
              <Globe className="h-3.5 w-3.5 text-primary" />
              {language === 'en' ? 'ಕನ್ನಡ' : 'English'}
            </button>

            {user ? (
              <div className="hidden md:flex items-center gap-2">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setNotifOpen((o) => !o)}
                    className="relative rounded-lg p-2 text-gray-600 hover:bg-gray-100"
                    aria-label="Notifications"
                  >
                    <Bell className="h-5 w-5" />
                    {unreadCount > 0 && (
                      <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-secondary text-[10px] font-bold text-white">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>
                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 rounded-xl border border-gray-200 bg-white p-3 shadow-xl">
                      <div className="flex items-center justify-between pb-2 border-b">
                        <span className="text-sm font-bold">Notifications</span>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={handleMarkAllRead}
                            className="text-xs font-medium text-primary hover:underline"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <p className="py-4 text-center text-xs text-gray-500">No notifications yet.</p>
                        ) : (
                          notifications.map((n) => (
                            <Link
                              key={n.id}
                              to={n.link || dashboardHref}
                              onClick={() => setNotifOpen(false)}
                              className={`block rounded-lg p-2.5 text-xs ${
                                n.isRead ? 'bg-gray-50 text-gray-600' : 'bg-accent/60 text-charcoal font-medium'
                              }`}
                            >
                              <p className="font-semibold">{n.title}</p>
                              <p className="mt-0.5 opacity-80">{n.message}</p>
                            </Link>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <Button asChild size="sm" variant="default">
                  <Link to={dashboardHref}>
                    <LayoutDashboard className="h-4 w-4" />
                    {t(language, 'navDashboard')}
                  </Link>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setLogoutModalOpen(true)}
                  aria-label="Sign Out"
                  title="Sign Out"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Button asChild variant="ghost" size="sm">
                  <Link to="/login">{t(language, 'navLogin')}</Link>
                </Button>
                <Button asChild size="sm">
                  <Link to="/register/customer">{t(language, 'navRegister')}</Link>
                </Button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 md:hidden"
              aria-label="Toggle navigation menu"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="border-t border-gray-100 bg-white px-4 py-4 md:hidden space-y-2">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-charcoal hover:bg-accent"
              >
                <item.icon className="h-4 w-4 text-primary" />
                {item.label}
              </NavLink>
            ))}
            <div className="border-t border-gray-100 pt-3 flex flex-col gap-2">
              {user ? (
                <>
                  <Button asChild size="sm" onClick={() => setMenuOpen(false)}>
                    <Link to={dashboardHref}>{t(language, 'navDashboard')}</Link>
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setLogoutModalOpen(true)}>
                    {t(language, 'navLogout')}
                  </Button>
                </>
              ) : (
                <>
                  <Button asChild size="sm" variant="outline" onClick={() => setMenuOpen(false)}>
                    <Link to="/login">{t(language, 'navLogin')}</Link>
                  </Button>
                  <Button asChild size="sm" onClick={() => setMenuOpen(false)}>
                    <Link to="/register/customer">Register as Customer</Link>
                  </Button>
                  <Button asChild size="sm" variant="secondary" onClick={() => setMenuOpen(false)}>
                    <Link to="/register/vendor">Register as Vendor</Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-emerald-950/10 bg-[#14532d] text-emerald-50">
        <div className="w-full px-4 py-10 sm:px-6 lg:px-10">
          <div className="grid gap-8 md:grid-cols-4">
            <div className="md:col-span-2">
              <div className="flex items-center gap-2">
                <Store className="h-6 w-6 text-orange-400" />
                <span className="text-xl font-extrabold text-white">VendorConnect</span>
              </div>
              <p className="mt-3 max-w-md text-sm text-emerald-100/80">
                A community-driven digital marketplace empowering local vendors with daily
                availability updates, Kannada voice assistance, fair price comparison, and
                end-of-day discount offers.
              </p>
            </div>
            <div>
              <h4 className="text-sm font-bold text-white uppercase tracking-wider">Explore</h4>
              <ul className="mt-3 space-y-2 text-sm text-emerald-100/80">
                <li><Link to="/marketplace" className="hover:text-white">Marketplace</Link></li>
                <li><Link to="/nearby" className="hover:text-white">Nearby Vendors</Link></li>
                <li><Link to="/compare" className="hover:text-white">Compare Prices</Link></li>
                <li><Link to="/offers" className="hover:text-white">Daily Offers</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-bold text-white uppercase tracking-wider">Get Started</h4>
              <ul className="mt-3 space-y-2 text-sm text-emerald-100/80">
                <li><Link to="/register/customer" className="hover:text-white">Customer Signup</Link></li>
                <li><Link to="/register/vendor" className="hover:text-white">Vendor Onboarding</Link></li>
                <li><Link to="/login" className="hover:text-white">Sign In</Link></li>
                <li>
                  <a
                    href="http://localhost:5000/api-docs"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-white"
                  >
                    Swagger API Docs
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-8 border-t border-white/15 pt-5 text-xs text-emerald-200/70 flex flex-col sm:flex-row justify-between gap-2">
            <span>© 2026 VendorConnect</span>
          </div>
        </div>
      </footer>

      <LogoutConfirmModal
        open={logoutModalOpen}
        onCancel={() => setLogoutModalOpen(false)}
        onConfirm={handleLogout}
      />
    </div>
  );
}
