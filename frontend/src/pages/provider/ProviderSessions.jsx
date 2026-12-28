import { useEffect, useState } from 'react';
import { Activity, Wallet, Zap, Star } from 'lucide-react';
import api from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';
import { EmptyState, LoadingSpinner } from '../../components/common/Feedback';
import { formatCurrency, formatDateTime } from '../../utils/format';

export function ProviderSessions() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/sessions/history')
      .then((res) => setSessions(res.data.data.sessions || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading charging sessions..." />;

  const completed = sessions.filter((s) => s.status === 'completed');
  const totalEarnings = completed.reduce((acc, s) => acc + (s.totalCost || 0), 0);
  const totalKWh = completed.reduce((acc, s) => acc + (s.consumedUnits || 0), 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <Wallet className="h-5 w-5 text-brand" />
          <p className="mt-2 text-2xl font-bold text-ink">{formatCurrency(totalEarnings)}</p>
          <p className="text-xs text-ink-secondary">Estimated Earnings (Completed)</p>
        </div>
        <div className="card p-5">
          <Zap className="h-5 w-5 text-brand" />
          <p className="mt-2 text-2xl font-bold text-ink">{totalKWh.toFixed(2)} kWh</p>
          <p className="text-xs text-ink-secondary">Total Units Recorded</p>
        </div>
        <div className="card p-5">
          <Activity className="h-5 w-5 text-brand" />
          <p className="mt-2 text-2xl font-bold text-ink">{sessions.length}</p>
          <p className="text-xs text-ink-secondary">Total Sessions</p>
        </div>
      </div>

      {sessions.length === 0 ? (
        <EmptyState icon={Activity} title="No charging sessions yet" description="Start a session from your confirmed bookings to track energy and earnings." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-line bg-surface-secondary text-xs uppercase text-ink-secondary">
              <tr>
                <th className="px-4 py-3">Booking / Facility</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Started</th>
                <th className="px-4 py-3">Units (kWh)</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {sessions.map((s) => (
                <tr key={s._id} className="hover:bg-surface-secondary/50">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-ink">{s.bookingId?.bookingCode}</p>
                    <p className="text-xs text-ink-secondary">{s.chargingPointId?.facilityName}</p>
                  </td>
                  <td className="px-4 py-3 text-xs">{s.customerId?.name}</td>
                  <td className="px-4 py-3 text-xs text-ink-secondary">{formatDateTime(s.startTime)}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-ink">{s.consumedUnits} kWh</p>
                    <p className="text-[10px] text-ink-secondary">{s.measurementType?.replace(/_/g, ' ')}</p>
                  </td>
                  <td className="px-4 py-3 font-bold text-brand">{formatCurrency(s.totalCost)}</td>
                  <td className="px-4 py-3"><StatusBadge status={s.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function ProviderReviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/providers/reviews')
      .then((res) => setReviews(res.data.data.reviews || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading reviews..." />;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-ink">Customer Reviews</h2>
        <p className="text-sm text-ink-secondary">Verified ratings submitted after completed charging sessions.</p>
      </div>
      {reviews.length === 0 ? (
        <EmptyState icon={Star} title="No reviews received yet" description="Once EV owners complete sessions, their feedback will appear here." />
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div key={r._id} className="card p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-ink">{r.customerId?.name}</p>
                  <p className="text-xs text-ink-secondary">{r.chargingPointId?.facilityName}</p>
                </div>
                <div className="flex items-center gap-0.5 text-amber-500">
                  {Array.from({ length: r.rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" />
                  ))}
                </div>
              </div>
              {r.comment && <p className="mt-2 text-sm text-ink-secondary">{r.comment}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
