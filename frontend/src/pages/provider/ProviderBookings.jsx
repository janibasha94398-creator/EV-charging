import { useEffect, useState } from 'react';
import { Check, X, Play, CheckCircle2, Calendar, CreditCard } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/common/StatusBadge';
import { EmptyState, LoadingSpinner } from '../../components/common/Feedback';
import { Modal } from '../../components/common/Modal';
import { calculateChargingCost, formatCurrency } from '../../utils/format';

export default function ProviderBookings() {
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [completeModal, setCompleteModal] = useState(null);
  const [consumedUnits, setConsumedUnits] = useState('');
  const [sessionNotes, setSessionNotes] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('paid');
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/bookings/provider-bookings', {
        params: statusFilter ? { status: statusFilter } : {},
      });
      setBookings(data.data.bookings || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const handleStatus = async (bookingId, status) => {
    try {
      await api.patch(`/bookings/${bookingId}/status`, { status });
      toast.success(`Booking ${status}.`);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleStartSession = async (bookingId) => {
    try {
      await api.post('/sessions/start', { bookingId });
      toast.success('Charging session started!');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleCompleteSession = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/sessions/complete', {
        bookingId: completeModal._id,
        consumedUnits: Number(consumedUnits),
        notes: sessionNotes,
        paymentStatus,
      });
      toast.success('Charging session completed and final amount calculated.');
      setCompleteModal(null);
      setConsumedUnits('');
      setSessionNotes('');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkPaid = async (bookingId) => {
    try {
      await api.patch(`/bookings/${bookingId}/payment`, { markPaid: true });
      toast.success('Payment marked as received.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const previewCost = completeModal
    ? calculateChargingCost(consumedUnits, completeModal.pricePerKWhSnapshot)
    : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-ink">Booking Requests &amp; Active Sessions</h2>
          <p className="text-sm text-ink-secondary">Accept slots (double-booking protected), start charging, and record consumed kWh.</p>
        </div>
        <select
          className="input-field w-auto"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Bookings</option>
          <option value="pending">Pending Requests</option>
          <option value="accepted,confirmed">Confirmed / Accepted</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading booking requests..." />
      ) : bookings.length === 0 ? (
        <EmptyState icon={Calendar} title="No bookings in this view" description="Customer charging requests for your facilities will appear here." />
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div key={b._id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-brand">{b.bookingCode}</span>
                    <StatusBadge status={b.status} />
                    <StatusBadge status={b.paymentStatus} label={`Payment: ${b.paymentStatus.replace('_', ' ')}`} />
                  </div>
                  <h3 className="mt-1.5 text-base font-semibold text-ink">
                    {b.customerId?.name || 'EV Owner'} · <span className="text-ink-secondary font-normal">{b.customerId?.phone}</span>
                  </h3>
                  <p className="text-xs text-ink-secondary">{b.chargingPointId?.facilityName}</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-ink">{formatCurrency(b.finalCost ?? b.estimatedCost)}</p>
                  <p className="text-[11px] text-ink-secondary">
                    {b.finalUnits !== null && b.finalUnits !== undefined
                      ? `Final: ${b.finalUnits} kWh (manual entry)`
                      : `Est: ${b.requestedUnits} kWh × ${formatCurrency(b.pricePerKWhSnapshot)}`}
                  </p>
                </div>
              </div>

              <div className="mt-3 grid gap-2 text-xs text-ink-secondary sm:grid-cols-3">
                <p>Date: <strong className="text-ink">{b.bookingDate}</strong></p>
                <p>Slot: <strong className="text-ink">{b.startTime} – {b.endTime}</strong></p>
                <p>Vehicle: <strong className="text-ink">{b.vehicleDetails?.brand} {b.vehicleDetails?.model} ({b.vehicleDetails?.registrationNumber || b.vehicleDetails?.vehicleType})</strong></p>
              </div>

              {b.customerNotes && (
                <p className="mt-2 rounded-lg bg-surface-secondary px-3 py-2 text-xs text-ink-secondary">
                  <strong className="text-ink">Customer Note:</strong> {b.customerNotes}
                </p>
              )}
              {b.paymentReference && (
                <p className="mt-2 text-xs text-ink-secondary">
                  Ref ({b.paymentMethod.toUpperCase()}): <strong className="text-ink">{b.paymentReference}</strong>
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                {b.status === 'pending' && (
                  <>
                    <button onClick={() => handleStatus(b._id, 'confirmed')} className="btn-primary px-3.5 py-1.5 text-xs">
                      <Check className="h-3.5 w-3.5" /> Accept &amp; Confirm
                    </button>
                    <button onClick={() => handleStatus(b._id, 'rejected')} className="btn-danger px-3.5 py-1.5 text-xs">
                      <X className="h-3.5 w-3.5" /> Reject
                    </button>
                  </>
                )}

                {['accepted', 'confirmed'].includes(b.status) && (
                  <button onClick={() => handleStartSession(b._id)} className="btn-primary px-3.5 py-1.5 text-xs">
                    <Play className="h-3.5 w-3.5" /> Start Charging Session
                  </button>
                )}

                {b.status === 'in_progress' && (
                  <button
                    onClick={() => {
                      setCompleteModal(b);
                      setConsumedUnits(String(b.requestedUnits || ''));
                      setSessionNotes('');
                      setPaymentStatus('paid');
                    }}
                    className="btn-primary px-3.5 py-1.5 text-xs"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Complete &amp; Record kWh
                  </button>
                )}

                {b.status === 'completed' && b.paymentStatus !== 'paid' && (
                  <button onClick={() => handleMarkPaid(b._id)} className="btn-outline-green px-3.5 py-1.5 text-xs">
                    <CreditCard className="h-3.5 w-3.5" /> Confirm Payment Received
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Complete Session Modal */}
      <Modal
        open={Boolean(completeModal)}
        onClose={() => setCompleteModal(null)}
        title="Complete Charging Session"
        subtitle={`Booking: ${completeModal?.bookingCode} · Rate: ${formatCurrency(completeModal?.pricePerKWhSnapshot)}/kWh`}
      >
        <form onSubmit={handleCompleteSession} className="space-y-4">
          <div>
            <label className="label-text">Actual Consumed Electricity (kWh) *</label>
            <input
              type="number"
              required
              min="0"
              max="500"
              step="0.01"
              className="input-field"
              value={consumedUnits}
              onChange={(e) => setConsumedUnits(e.target.value)}
            />
            <p className="mt-1 text-[11px] text-ink-secondary">
              Recorded transparently as <strong>manual provider entry</strong> (not claimed as smart-meter verified).
            </p>
          </div>

          <div className="rounded-xl border border-brand-border bg-brand-soft p-3.5 flex items-center justify-between">
            <span className="text-xs font-semibold text-brand-dark">Calculated Final Amount</span>
            <span className="text-xl font-bold text-brand-dark">{formatCurrency(previewCost)}</span>
          </div>

          <div>
            <label className="label-text">Payment Status</label>
            <select className="input-field" value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)}>
              <option value="paid">Paid (Cash / UPI Received)</option>
              <option value="unpaid">Unpaid (Pending)</option>
            </select>
          </div>

          <div>
            <label className="label-text">Session Notes (optional)</label>
            <textarea rows={2} className="input-field" placeholder="Sub-meter reading notes..." value={sessionNotes} onChange={(e) => setSessionNotes(e.target.value)} />
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setCompleteModal(null)}>Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Saving...' : 'Complete Session'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
