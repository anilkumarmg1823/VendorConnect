import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAppDispatch } from '@/hooks/useRedux';
import { fetchCurrentUser } from '@/store/authSlice';
import { PublicLayout } from '@/layouts/PublicLayout';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Toaster } from '@/components/ui/toaster';

// Public Pages
import { LandingPage } from '@/pages/LandingPage';
import { MarketplacePage } from '@/pages/MarketplacePage';
import { NearbyVendorsPage } from '@/pages/NearbyVendorsPage';
import { ProductComparisonPage } from '@/pages/ProductComparisonPage';
import { DailyOffersPage } from '@/pages/DailyOffersPage';
import { VendorDetailsPage } from '@/pages/VendorDetailsPage';

// Auth Pages
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterCustomerPage } from '@/pages/auth/RegisterCustomerPage';
import { RegisterVendorPage } from '@/pages/auth/RegisterVendorPage';

// Customer Pages
import { CustomerDashboardPage } from '@/pages/customer/CustomerDashboardPage';
import { CustomerEnquiriesPage } from '@/pages/customer/CustomerEnquiriesPage';
import { CustomerProfilePage } from '@/pages/customer/CustomerProfilePage';

// Vendor Pages
import { VendorDashboardPage } from '@/pages/vendor/VendorDashboardPage';
import { VendorProfilePage } from '@/pages/vendor/VendorProfilePage';
import { VendorProductsPage } from '@/pages/vendor/VendorProductsPage';
import { VendorProductFormPage } from '@/pages/vendor/VendorProductFormPage';
import { VendorAvailabilityPage } from '@/pages/vendor/VendorAvailabilityPage';
import { VoiceAssistantPage } from '@/pages/vendor/VoiceAssistantPage';
import { VendorEnquiriesPage } from '@/pages/vendor/VendorEnquiriesPage';
import { VendorOffersPage } from '@/pages/vendor/VendorOffersPage';

// Admin Pages
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminVendorsPage } from '@/pages/admin/AdminVendorsPage';
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage';
import { AdminCategoriesPage } from '@/pages/admin/AdminCategoriesPage';
import { AdminMonitorPage } from '@/pages/admin/AdminMonitorPage';

export function AppRoutes() {
  return (
    <Routes>
      {/* Public Marketplace Routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/marketplace" element={<MarketplacePage />} />
        <Route path="/nearby" element={<NearbyVendorsPage />} />
        <Route path="/compare" element={<ProductComparisonPage />} />
        <Route path="/offers" element={<DailyOffersPage />} />
        <Route path="/vendors/:id" element={<VendorDetailsPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register/customer" element={<RegisterCustomerPage />} />
        <Route path="/register/vendor" element={<RegisterVendorPage />} />
      </Route>

      {/* Customer Portal */}
      <Route
        path="/customer"
        element={
          <ProtectedRoute allowedRoles={['CUSTOMER']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<CustomerDashboardPage />} />
        <Route path="enquiries" element={<CustomerEnquiriesPage />} />
        <Route path="profile" element={<CustomerProfilePage />} />
      </Route>

      {/* Vendor Console */}
      <Route
        path="/vendor"
        element={
          <ProtectedRoute allowedRoles={['VENDOR']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<VendorDashboardPage />} />
        <Route path="profile" element={<VendorProfilePage />} />
        <Route path="products" element={<VendorProductsPage />} />
        <Route path="products/new" element={<VendorProductFormPage />} />
        <Route path="products/:id/edit" element={<VendorProductFormPage />} />
        <Route path="availability" element={<VendorAvailabilityPage />} />
        <Route path="voice-assistant" element={<VoiceAssistantPage />} />
        <Route path="enquiries" element={<VendorEnquiriesPage />} />
        <Route path="offers" element={<VendorOffersPage />} />
      </Route>

      {/* Admin Governance Console */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboardPage />} />
        <Route path="vendors" element={<AdminVendorsPage />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="categories" element={<AdminCategoriesPage />} />
        <Route path="monitor" element={<AdminMonitorPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(fetchCurrentUser());
  }, [dispatch]);

  return (
    <BrowserRouter>
      <AppRoutes />
      <Toaster />
    </BrowserRouter>
  );
}
