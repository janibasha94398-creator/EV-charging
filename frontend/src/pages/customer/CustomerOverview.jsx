import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Heart,
  Search,
  Zap,
  ArrowRight,
  Bell,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/common/StatusBadge';
import CostCalculator from '../../components/booking/CostCalculator';
import { LoadingSpinner } from '../../components/common/Feedback';
import { formatCurrency } from '../../utils/format';

export default function CustomerOverview() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [favourites, setFavourites] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/bookings/my-bookings', { params: { limit: 50 } }),
      api.get('/favourites'),
      api.get('/notifications'),
      api.get('/charging-points', { params: { availability: 'available', limit: 3 } }),
    ])
      .then(([bRes, fRes, nRes, sRes]) => {
        setBookings(bRes.data.data.bookings || []);
        setFavourites(fRes.data.data.favourites || []);
        setNotifications(nRes.data.data.notifications || []);
        setStations(sRes.data.data.chargingPoints || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading your dashboard..." />;

  const pending = bookings.filter((b) => b.status === 'pending').length;
  const upcoming = bookings.filter((b) => ['accepted', 'confirmed', 'in_progress'].includes(b.status)).length;
  const completed = bookings.filter((b) => b.status === 'completed').length;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="card border-brand-border bg-gradient-to-r from-brand-soft via-white to-white p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand">EV Owner Dashboard</p>
            <h2 className="mt-1 text-2xl font-bold text-ink">Welcome back, {user?.name}!</h2>
            <p className="mt-1 text-sm text-ink-secondary">
              {user?.vehicles?.length
                ? `${user.vehicles.length} vehicle(s) registered in your profile.`
                : 'Add your EV details in Profile for faster slot bookings.'}
            </p>
          </div>
          <Link to="/find-charging" className="btn-primary shrink-0">
            <Search className="h-4 w-4" />
            Find Charging
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Pending Requests', value: pending, icon: Clock, to: '/customer/bookings' },
          { label: 'Upcoming / Active', value: upcoming, icon: CalendarClock, to: '/customer/bookings' },
          { label: 'Completed Sessions', value: completed, icon: CheckCircle2, to: '/customer/bookings' },
          { label: 'Favourite Stations', value: favourites.length, icon: Heart, to: '/customer/favourites' },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <Link key={s.label} to={s.to} className="card-hover p-5">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  <Icon className="h-5 w-5" />
                </div>
                <ArrowRight className="h-4 w-4 text-ink-secondary" />
              </div>
              <p className="mt-3 text-2xl font-bold text-ink">{s.value}</p>
              <p className="text-xs font-medium text-ink-secondary">{s.label}</p>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Activity */}
        <div className="card p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-ink">Recent Bookings</h3>
            <Link to="/customer/bookings" className="text-xs font-semibold text-brand hover:underline">
              View All
            </Link>
          </div>
          {bookings.length === 0 ? (
            <div className="py-10 text-center text-sm text-ink-secondary">
              No bookings yet.{' '}
              <Link to="/find-charging" className="font-semibold text-brand hover:underline">
                Search for a charging facility
              </Link>
              .
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {bookings.slice(0, 5).map((b) => (
                <div
                  key={b._id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface-secondary p-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-ink">{b.chargingPointId?.facilityName || 'Charging Facility'}</p>
                    <p className="text-xs text-ink-secondary">
                      {b.bookingDate} · {b.startTime}–{b.endTime} · {b.bookingCode}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-ink">
                      {formatCurrency(b.finalCost ?? b.estimatedCost)}
                    </span>
                    <StatusBadge status={b.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Notifications preview */}
        <div className="card p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-semibold text-ink">
              <Bell className="h-4 w-4 text-brand" />
              Notifications
            </h3>
            <Link to="/customer/notifications" className="text-xs font-semibold text-brand hover:underline">
              All
            </Link>
          </div>
          {notifications.length === 0 ? (
            <p className="py-8 text-center text-sm text-ink-secondary">No notifications yet.</p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {notifications.slice(0, 4).map((n) => (
                <div
                  key={n._id}
                  className={`rounded-xl border p-3 text-xs ${
                    n.isRead ? 'border-line bg-white' : 'border-brand-border bg-brand-soft/40'
                  }`}
                >
                  <p className="font-semibold text-ink">{n.title}</p>
                  <p className="mt-0.5 text-ink-secondary">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Available Stations & Calculator */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="card p-5 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-ink">Available Charging Stations</h3>
            <Link to="/find-charging?availability=available" className="text-xs font-semibold text-brand hover:underline">
              Explore
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {stations.length === 0 ? (
              <p className="text-sm text-ink-secondary">No stations currently listed as available.</p>
            ) : (
              stations.map((st) => (
                <Link
                  key={st._id}
                  to={`/charging/${st._id}`}
                  className="flex items-center justify-between rounded-xl border border-line bg-surface-secondary p-3.5 transition hover:border-brand"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                      <Zap className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{st.facilityName}</p>
                      <p className="truncate text-xs text-ink-secondary">
                        {st.area}, {st.city} – {st.pinCode}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 ml-3">
                    <p className="text-sm font-bold text-brand">{formatCurrency(st.pricePerKWh)}/kWh</p>
                    <p className="text-[11px] text-ink-secondary">{st.powerKW} kW</p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-6">
          <CostCalculator defaultPrice={10} defaultUnits={20} compact />
        </div>
      </div>
    </div>
  );
}
