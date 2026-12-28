import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Zap,
  CalendarClock,
  CheckCircle2,
  Wallet,
  Plus,
  Star,
  AlertTriangle,
  Activity,
} from 'lucide-react';
import api from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';
import { LoadingSpinner } from '../../components/common/Feedback';
import { formatCurrency } from '../../utils/format';

export default function ProviderOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/providers/dashboard')
      .then((res) => setData(res.data.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading provider dashboard..." />;

  if (!data?.hasProfile) {
    return (
      <div className="card border-brand-border bg-brand-soft/40 p-8 text-center">
        <Zap className="mx-auto h-10 w-10 text-brand" />
        <h2 className="mt-3 text-2xl font-bold text-ink">Complete Your Provider Profile</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-ink-secondary">
          Before listing your EV charging facilities and receiving bookings, please register your provider profile and contact details.
        </p>
        <Link to="/provider/setup" className="btn-primary mt-6">
          Set Up Provider Profile
        </Link>
      </div>
    );
  }

  const { provider, stats, recentBookings, recentReviews } = data;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="card border-brand-border bg-gradient-to-r from-brand-soft via-white to-white p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand">Provider Hub</p>
              <StatusBadge status={provider.verificationStatus} />
            </div>
            <h2 className="mt-1 text-2xl font-bold text-ink">{provider.businessName}</h2>
            <p className="mt-0.5 text-sm text-ink-secondary">
              {provider.area}, {provider.city} – {provider.pinCode}
            </p>
          </div>
          <Link to="/provider/facilities/new" className="btn-primary shrink-0">
            <Plus className="h-4 w-4" />
            Add Charging Facility
          </Link>
        </div>
      </div>

      {provider.verificationStatus === 'pending' && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Provider verification pending</p>
            <p className="text-xs">
              You can add your charging facilities now. Upload safety/permission documents in{' '}
              <Link to="/provider/setup" className="underline font-semibold">Profile &amp; Documents</Link>{' '}
              so administrators can approve your Verified badge.
            </p>
          </div>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Total Facilities', value: `${stats.availableFacilities}/${stats.totalFacilities} active`, icon: Zap },
          { label: 'Pending Requests', value: stats.pendingBookings, icon: CalendarClock },
          { label: 'Completed Sessions', value: stats.completedSessions, icon: CheckCircle2 },
          { label: 'Estimated Earnings', value: formatCurrency(stats.estimatedEarnings), icon: Wallet },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="card p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <Icon className="h-5 w-5" />
              </div>
              <p className="mt-3 text-2xl font-bold text-ink">{card.value}</p>
              <p className="text-xs font-medium text-ink-secondary">{card.label}</p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card flex items-center justify-between p-5">
          <div>
            <p className="text-xs text-ink-secondary">Active Charging Sessions</p>
            <p className="text-xl font-bold text-ink">{stats.activeSessions}</p>
          </div>
          <Activity className="h-6 w-6 text-brand" />
        </div>
        <div className="card flex items-center justify-between p-5">
          <div>
            <p className="text-xs text-ink-secondary">Total Energy Recorded</p>
            <p className="text-xl font-bold text-ink">{stats.totalUnitsDelivered} kWh</p>
          </div>
          <Zap className="h-6 w-6 text-brand" />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Booking Requests */}
        <div className="card p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-ink">Recent Bookings</h3>
            <Link to="/provider/bookings" className="text-xs font-semibold text-brand hover:underline">
              Manage All
            </Link>
          </div>
          {recentBookings.length === 0 ? (
            <p className="py-8 text-center text-sm text-ink-secondary">No booking requests yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {recentBookings.map((b) => (
                <div
                  key={b._id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface-secondary p-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-ink">{b.customerId?.name || 'EV Owner'}</p>
                    <p className="text-xs text-ink-secondary">
                      {b.chargingPointId?.facilityName} · {b.bookingDate} ({b.startTime}–{b.endTime})
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-sm font-bold text-ink">{formatCurrency(b.finalCost ?? b.estimatedCost)}</span>
                    <StatusBadge status={b.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Reviews */}
        <div className="card p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-ink">Recent Reviews</h3>
            <Link to="/provider/reviews" className="text-xs font-semibold text-brand hover:underline">
              All
            </Link>
          </div>
          {recentReviews.length === 0 ? (
            <p className="py-8 text-center text-sm text-ink-secondary">No reviews yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {recentReviews.map((r) => (
                <div key={r._id} className="rounded-xl border border-line bg-surface-secondary p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-ink">{r.customerId?.name}</span>
                    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-current" /> {r.rating}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-ink-secondary">{r.comment || 'Rated facility'}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
