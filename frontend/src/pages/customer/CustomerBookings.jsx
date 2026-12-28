import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Star, Flag, MessageCircle, Phone, CreditCard, XCircle } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/common/StatusBadge';
import { EmptyState, LoadingSpinner } from '../../components/common/Feedback';
import { Modal } from '../../components/common/Modal';
import { formatCurrency } from '../../utils/format';
import { buildTelUrl, buildWhatsAppUrl } from '../../utils/whatsapp';

export default function CustomerBookings() {
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);

  // Review modal
  const [reviewBooking, setReviewBooking] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  // Payment ref modal
  const [payBooking, setPayBooking] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [paymentReference, setPaymentReference] = useState('');

  // Complaint modal
  const [complaintBooking, setComplaintBooking] = useState(null);
  const [complaintSubject, setComplaintSubject] = useState('');
  const [complaintDesc, setComplaintDesc] = useState('');

  const [submitting, setSubmitting] = useState(false);

  const loadBookings = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/bookings/my-bookings', {
        params: filter ? { status: filter } : {},
      });
      setBookings(data.data.bookings || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, [filter]);

  const handleCancel = async (bookingId) => {
    if (!window.confirm('Cancel this charging booking request?')) return;
    try {
      await api.patch(`/bookings/${bookingId}/cancel`, { cancelReason: 'Cancelled by customer' });
      toast.success('Booking cancelled.');
      loadBookings();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/reviews', { bookingId: reviewBooking._id, rating, comment });
      toast.success('Review submitted! Thank you for your feedback.');
      setReviewBooking(null);
      setRating(5);
      setComment('');
      loadBookings();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const submitPaymentRef = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.patch(`/bookings/${payBooking._id}/payment`, {
        paymentMethod,
        paymentReference,
      });
      toast.success('Payment reference saved. Provider will confirm receipt.');
      setPayBooking(null);
      setPaymentReference('');
      loadBookings();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const submitComplaint = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/complaints', {
        bookingId: complaintBooking._id,
        subject: complaintSubject,
        description: complaintDesc,
      });
      toast.success('Complaint submitted to admin.');
      setComplaintBooking(null);
      setComplaintSubject('');
      setComplaintDesc('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-ink">My Bookings &amp; Charging History</h2>
          <p className="text-sm text-ink-secondary">Track slots, estimated vs. actual units, payments, and reviews.</p>
        </div>
        <select
          className="input-field w-auto"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="accepted">Accepted</option>
          <option value="confirmed">Confirmed</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading bookings..." />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No bookings found"
          description="Search for an EV charging facility near you and request your first time slot."
          action={<Link to="/find-charging" className="btn-primary">Find Charging</Link>}
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => {
            const cp = b.chargingPointId;
            const prov = b.providerId;
            const waUrl = prov?.publicContactAllowed !== false ? buildWhatsAppUrl(prov?.contactNumber, cp?.facilityName) : null;
            const telUrl = prov?.publicContactAllowed !== false ? buildTelUrl(prov?.contactNumber) : null;
            const canCancel = ['pending', 'accepted', 'confirmed'].includes(b.status);

            return (
              <div key={b._id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-brand">{b.bookingCode}</span>
                      <StatusBadge status={b.status} />
                      <StatusBadge status={b.paymentStatus} label={`Payment: ${b.paymentStatus.replace('_', ' ')}`} />
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-ink">
                      {cp?.facilityName || 'Charging Facility'}
                    </h3>
                    <p className="text-xs text-ink-secondary">
                      {prov?.businessName} · {cp?.area}, {cp?.city} – {cp?.pinCode}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-ink">
                      {formatCurrency(b.finalCost ?? b.estimatedCost)}
                    </p>
                    <p className="text-[11px] text-ink-secondary">
                      {b.finalUnits !== null && b.finalUnits !== undefined
                        ? `Recorded: ${b.finalUnits} kWh (${b.measurementType.replace(/_/g, ' ')})`
                        : `Est.: ${b.requestedUnits} kWh × ${formatCurrency(b.pricePerKWhSnapshot)}`}
                    </p>
                  </div>
                </div>

                <div className="mt-3 grid gap-2 text-xs text-ink-secondary sm:grid-cols-3">
                  <p>Date: <strong className="text-ink">{b.bookingDate}</strong></p>
                  <p>Slot: <strong className="text-ink">{b.startTime} – {b.endTime}</strong></p>
                  <p>Vehicle: <strong className="text-ink">{b.vehicleDetails?.brand} {b.vehicleDetails?.model} ({b.vehicleDetails?.vehicleType})</strong></p>
                </div>

                {b.providerNotes && (
                  <p className="mt-2 rounded-lg bg-surface-secondary px-3 py-2 text-xs text-ink-secondary">
                    <strong className="text-ink">Provider Note:</strong> {b.providerNotes}
                  </p>
                )}

                {b.paymentReference && (
                  <p className="mt-2 text-xs text-ink-secondary">
                    Payment Ref ({b.paymentMethod.toUpperCase()}): <strong className="text-ink">{b.paymentReference}</strong>
                  </p>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  {waUrl && (
                    <a href={waUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary px-3 py-1.5 text-xs text-brand-dark border-green-200 bg-brand-soft">
                      <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                    </a>
                  )}
                  {telUrl && (
                    <a href={telUrl} className="btn-secondary px-3 py-1.5 text-xs">
                      <Phone className="h-3.5 w-3.5" /> Call
                    </a>
                  )}
                  {b.status === 'completed' && (
                    <>
                      <button
                        onClick={() => { setReviewBooking(b); setRating(5); setComment(''); }}
                        className="btn-outline-green px-3 py-1.5 text-xs"
                      >
                        <Star className="h-3.5 w-3.5" /> Rate &amp; Review
                      </button>
                      {b.paymentStatus !== 'paid' && (
                        <button
                          onClick={() => { setPayBooking(b); setPaymentMethod('upi'); setPaymentReference(b.paymentReference || ''); }}
                          className="btn-secondary px-3 py-1.5 text-xs"
                        >
                          <CreditCard className="h-3.5 w-3.5" /> Record UPI / Cash Ref
                        </button>
                      )}
                    </>
                  )}
                  {canCancel && (
                    <button
                      onClick={() => handleCancel(b._id)}
                      className="btn-danger px-3 py-1.5 text-xs"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Cancel
                    </button>
                  )}
                  <button
                    onClick={() => { setComplaintBooking(b); setComplaintSubject(''); setComplaintDesc(''); }}
                    className="btn-secondary px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
                  >
                    <Flag className="h-3.5 w-3.5" /> Report Issue
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Review Modal */}
      <Modal
        open={Boolean(reviewBooking)}
        onClose={() => setReviewBooking(null)}
        title="Submit Rating & Review"
        subtitle={reviewBooking?.chargingPointId?.facilityName}
      >
        <form onSubmit={submitReview} className="space-y-4">
          <div>
            <label className="label-text">Rating</label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border transition ${
                    rating >= star
                      ? 'border-amber-300 bg-amber-50 text-amber-500'
                      : 'border-line bg-white text-slate-300'
                  }`}
                >
                  <Star className={`h-5 w-5 ${rating >= star ? 'fill-current' : ''}`} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label-text">Your Feedback</label>
            <textarea
              rows={4}
              className="input-field"
              placeholder="Share your charging experience, safety, and provider helpfulness..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setReviewBooking(null)}>Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Saving...' : 'Submit Review'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Payment Reference Modal */}
      <Modal
        open={Boolean(payBooking)}
        onClose={() => setPayBooking(null)}
        title="Record Direct Payment Reference"
        subtitle={`Amount: ${formatCurrency(payBooking?.finalCost ?? payBooking?.estimatedCost)}`}
      >
        <form onSubmit={submitPaymentRef} className="space-y-4">
          {payBooking?.providerId?.upiId && (
            <div className="rounded-xl border border-brand-border bg-brand-soft p-3 text-xs text-brand-dark">
              Provider UPI ID: <strong>{payBooking.providerId.upiId}</strong>
            </div>
          )}
          <div>
            <label className="label-text">Payment Method</label>
            <select
              className="input-field"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              <option value="upi">UPI Direct Transfer</option>
              <option value="cash">Cash Paid at Facility</option>
            </select>
          </div>
          <div>
            <label className="label-text">Transaction / Reference ID</label>
            <input
              type="text"
              required
              className="input-field"
              placeholder="e.g. UPI UTR number or CASH-PAID"
              value={paymentReference}
              onChange={(e) => setPaymentReference(e.target.value)}
            />
          </div>
          <p className="text-[11px] text-ink-secondary">
            Direct payments are marked as pending verification until confirmed by the provider.
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setPayBooking(null)}>Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Saving...' : 'Save Reference'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Complaint Modal */}
      <Modal
        open={Boolean(complaintBooking)}
        onClose={() => setComplaintBooking(null)}
        title="Submit Complaint"
        subtitle={`Booking: ${complaintBooking?.bookingCode}`}
      >
        <form onSubmit={submitComplaint} className="space-y-4">
          <div>
            <label className="label-text">Subject</label>
            <input
              type="text"
              required
              className="input-field"
              value={complaintSubject}
              onChange={(e) => setComplaintSubject(e.target.value)}
            />
          </div>
          <div>
            <label className="label-text">Description</label>
            <textarea
              rows={4}
              required
              className="input-field"
              value={complaintDesc}
              onChange={(e) => setComplaintDesc(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setComplaintBooking(null)}>Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Submitting...' : 'Submit Complaint'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
