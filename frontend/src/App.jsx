import { Routes, Route, Navigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Search,
  CalendarClock,
  Heart,
  User,
  Bell,
  Flag,
  Zap,
  PlusCircle,
  Activity,
  Star,
  Users,
  ShieldCheck,
  Building2,
} from 'lucide-react';

import MainLayout from './layouts/MainLayout';
import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './components/common/ProtectedRoute';

// Public pages
import HomePage from './pages/public/HomePage';
import FindChargingPage from './pages/public/FindChargingPage';
import ChargingDetailPage from './pages/public/ChargingDetailPage';
import BecomeProviderPage from './pages/public/BecomeProviderPage';
import AboutPage from './pages/public/AboutPage';
import ContactPage from './pages/public/ContactPage';
import { UnauthorizedPage, NotFoundPage } from './pages/public/ErrorPages';

// Auth pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';

// Customer pages
import CustomerOverview from './pages/customer/CustomerOverview';
import CustomerBookings from './pages/customer/CustomerBookings';
import CustomerFavourites from './pages/customer/CustomerFavourites';
import CustomerProfile from './pages/customer/CustomerProfile';
import CustomerComplaints from './pages/customer/CustomerComplaints';
import NotificationsPage from './pages/customer/NotificationsPage';

// Provider pages
import ProviderOverview from './pages/provider/ProviderOverview';
import ProviderSetup from './pages/provider/ProviderSetup';
import ProviderFacilities from './pages/provider/ProviderFacilities';
import ProviderFacilityForm from './pages/provider/ProviderFacilityForm';
import ProviderBookings from './pages/provider/ProviderBookings';
import { ProviderSessions, ProviderReviews } from './pages/provider/ProviderSessions';

// Admin pages
import AdminOverview from './pages/admin/AdminOverview';
import AdminProviders from './pages/admin/AdminProviders';
import { AdminUsers, AdminFacilities, AdminBookings } from './pages/admin/AdminManagement';
import AdminComplaints from './pages/admin/AdminComplaints';

const customerNav = [
  { to: '/customer', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/find-charging', label: 'Search Stations', icon: Search },
  { to: '/customer/bookings', label: 'My Bookings', icon: CalendarClock },
  { to: '/customer/favourites', label: 'Favourites', icon: Heart },
  { to: '/customer/profile', label: 'Profile & EVs', icon: User },
  { to: '/customer/complaints', label: 'Complaints', icon: Flag },
  { to: '/customer/notifications', label: 'Notifications', icon: Bell },
  { to: '/customer/become-provider', label: 'Become Provider', icon: Zap },
];

const providerNav = [
  { to: '/provider', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/provider/facilities', label: 'My Facilities', icon: Building2 },
  { to: '/provider/facilities/new', label: 'Add Facility', icon: PlusCircle },
  { to: '/provider/bookings', label: 'Bookings', icon: CalendarClock },
  { to: '/provider/sessions', label: 'Sessions & Earnings', icon: Activity },
  { to: '/provider/reviews', label: 'Reviews', icon: Star },
  { to: '/provider/setup', label: 'Profile & Docs', icon: ShieldCheck },
  { to: '/provider/notifications', label: 'Notifications', icon: Bell },
];

const adminNav = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/providers', label: 'Verify Providers', icon: ShieldCheck },
  { to: '/admin/facilities', label: 'Charging Facilities', icon: Zap },
  { to: '/admin/users', label: 'User Accounts', icon: Users },
  { to: '/admin/bookings', label: 'All Bookings', icon: CalendarCheckIcon },
  { to: '/admin/complaints', label: 'Complaints', icon: Flag },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell },
];

function CalendarCheckIcon(props) {
  return <CalendarClock {...props} />;
}

export default function App() {
  return (
    <Routes>
      {/* Public Website */}
      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/find-charging" element={<FindChargingPage />} />
        <Route path="/charging/:id" element={<ChargingDetailPage />} />
        <Route path="/become-provider" element={<BecomeProviderPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />
      </Route>

      {/* Customer Dashboard */}
      <Route
        path="/customer"
        element={
          <ProtectedRoute roles={['customer', 'provider']}>
            <DashboardLayout title="EV Owner Dashboard" roleLabel="Customer Account" navItems={customerNav} />
          </ProtectedRoute>
        }
      >
        <Route index element={<CustomerOverview />} />
        <Route path="bookings" element={<CustomerBookings />} />
        <Route path="favourites" element={<CustomerFavourites />} />
        <Route path="profile" element={<CustomerProfile />} />
        <Route path="complaints" element={<CustomerComplaints />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="become-provider" element={<ProviderSetup />} />
      </Route>

      {/* Provider Dashboard */}
      <Route
        path="/provider"
        element={
          <ProtectedRoute roles={['provider']}>
            <DashboardLayout title="Provider Dashboard" roleLabel="Electricity Sharer" navItems={providerNav} />
          </ProtectedRoute>
        }
      >
        <Route index element={<ProviderOverview />} />
        <Route path="setup" element={<ProviderSetup />} />
        <Route path="facilities" element={<ProviderFacilities />} />
        <Route path="facilities/new" element={<ProviderFacilityForm />} />
        <Route path="facilities/:id/edit" element={<ProviderFacilityForm />} />
        <Route path="bookings" element={<ProviderBookings />} />
        <Route path="sessions" element={<ProviderSessions />} />
        <Route path="reviews" element={<ProviderReviews />} />
        <Route path="notifications" element={<NotificationsPage />} />
      </Route>

      {/* Admin Dashboard */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute roles={['admin']}>
            <DashboardLayout title="Admin Dashboard" roleLabel="Platform Administrator" navItems={adminNav} />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminOverview />} />
        <Route path="providers" element={<AdminProviders />} />
        <Route path="facilities" element={<AdminFacilities />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="bookings" element={<AdminBookings />} />
        <Route path="complaints" element={<AdminComplaints />} />
        <Route path="notifications" element={<NotificationsPage />} />
      </Route>

      <Route path="/dashboard" element={<Navigate to="/customer" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
