import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  ShieldCheck,
  Zap,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Wallet,
  AlertTriangle,
} from 'lucide-react';
import api from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';
import { LoadingSpinner } from '../../components/common/Feedback';
import { formatCurrency } from '../../utils/format';

export default function AdminOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setData(res.data.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading platform analytics..." />;

  const stats = data?.stats || {};
  const cards = [
    { label: 'Registered Customers', value: stats.totalCustomers, icon: Users, to: '/admin/users' },
    { label: 'Registered Providers', value: stats.totalProviders, icon: ShieldCheck, to: '/admin/providers' },
    { label: 'Pending Verifications', value: stats.pendingProviders, icon: AlertTriangle, to: '/admin/providers' },
    { label: 'Active Facilities', value: `${stats.verifiedFacilities}/${stats.totalFacilities} verified`, icon: Zap, to: '/admin/facilities' },
    { label: 'Total Bookings', value: stats.totalBookings, icon: CalendarCheck, to: '/admin/bookings' },
    { label: 'Completed Bookings', value: stats.completedBookings, icon: CheckCircle2, to: '/admin/bookings' },
    { label: 'Pending Bookings', value: stats.pendingBookings, icon: Clock, to: '/admin/bookings' },
    { label: 'Paid Revenue (Recorded)', value: formatCurrency(stats.paidRevenue), icon: Wallet, to: '/admin/bookings' },
  ];

  return (
    <div className="space-y-6">
      <div className="card border-brand-border bg-gradient-to-r from-brand-soft via-white to-white p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand">Platform Governance</p>
        <h2 className="mt-1 text-2xl font-bold text-ink">ChargeShare Admin Control Center</h2>
        <p className="mt-1 text-sm text-ink-secondary">
          Live metrics computed from MongoDB · {stats.totalEnergyDeliveredKWh || 0} kWh total recorded energy · {stats.openComplaints || 0} open complaint(s).
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link key={c.label} to={c.to} className="card-hover p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <Icon className="h-5 w-5" />
              </div>
              <p className="mt-3 text-2xl font-bold text-ink">{c.value}</p>
              <p className="text-xs font-medium text-ink-secondary">{c.label}</p>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="card p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-ink">Recent Bookings</h3>
            <Link to="/admin/bookings" className="text-xs font-semibold text-brand hover:underline">View All</Link>
          </div>
          <div className="mt-4 space-y-2.5">
            {(data?.recentBookings || []).map((b) => (
              <div key={b._id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface-secondary p-3 text-xs">
                <div>
                  <p className="font-semibold text-ink">{b.bookingCode} · {b.chargingPointId?.facilityName}</p>
                  <p className="text-ink-secondary">{b.customerId?.name} → {b.providerId?.businessName}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-ink">{formatCurrency(b.finalCost ?? b.estimatedCost)}</span>
                  <StatusBadge status={b.status} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-ink">Recent Providers</h3>
            <Link to="/admin/providers" className="text-xs font-semibold text-brand hover:underline">Review</Link>
          </div>
          <div className="mt-4 space-y-2.5">
            {(data?.recentProviders || []).map((p) => (
              <div key={p._id} className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-secondary p-3 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink">{p.businessName}</p>
                  <p className="truncate text-ink-secondary">{p.city} – {p.pinCode}</p>
                </div>
                <StatusBadge status={p.verificationStatus} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
