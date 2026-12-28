import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Zap,
  Clock,
  ShieldCheck,
  BadgeCheck,
  Phone,
  MessageCircle,
  Heart,
  Star,
  Car,
  ParkingSquare,
  Calendar,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Flag,
} from 'lucide-react';
import api, { getErrorMessage, resolveAssetUrl } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/common/StatusBadge';
import { LoadingSpinner } from '../../components/common/Feedback';
import { Modal } from '../../components/common/Modal';
import StationMap from '../../components/map/StationMap';
import {
  formatCurrency,
  formatOperatingHours,
  formatDate,
  getTodayDateString,
  calculateChargingCost,
} from '../../utils/format';
import { buildWhatsAppUrl, buildTelUrl, formatPhoneDisplay } from '../../utils/whatsapp';
import { VEHICLE_TYPES, CONNECTOR_TYPES } from '../../utils/constants';

export default function ChargingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();

  const [station, setStation] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isFav, setIsFav] = useState(false);

  // Booking form state
  const [bookingDate, setBookingDate] = useState(getTodayDateString());
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('12:00');
  const [requestedUnits, setRequestedUnits] = useState(15);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [customerNotes, setCustomerNotes] = useState('');
  const [vehicleDetails, setVehicleDetails] = useState({
    vehicleType: '4-Wheeler (Car)',
    brand: '',
    model: '',
    registrationNumber: '',
    connectorType: '',
  });
  const [bookedSlots, setBookedSlots] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // Complaint modal
  const [complaintOpen, setComplaintOpen] = useState(false);
  const [complaintSubject, setComplaintSubject] = useState('');
  const [complaintDesc, setComplaintDesc] = useState('');
  const [complaintLoading, setComplaintLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/charging-points/${id}`)
      .then((res) => {
        if (!active) return;
        const cp = res.data.data.chargingPoint;
        setStation(cp);
        setReviews(res.data.data.reviews || []);
        setVehicleDetails((prev) => ({
          ...prev,
          connectorType: cp.connectorTypes?.[0] || '',
          vehicleType: cp.supportedVehicles?.[0] || '4-Wheeler (Car)',
        }));
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  // Pre-fill default vehicle from logged-in user
  useEffect(() => {
    if (user?.vehicles && user.vehicles.length > 0) {
      const def = user.vehicles.find((v) => v.isDefault) || user.vehicles[0];
      setVehicleDetails({
        vehicleType: def.vehicleType || '4-Wheeler (Car)',
        brand: def.brand || '',
        model: def.model || '',
        registrationNumber: def.registrationNumber || '',
        connectorType: def.connectorType || '',
      });
    }
  }, [user]);

  // Fetch occupied slots for selected date
  useEffect(() => {
    if (!id || !bookingDate) return;
    api
      .get(`/bookings/slots/${id}`, { params: { date: bookingDate } })
      .then((res) => setBookedSlots(res.data.data.bookedSlots || []))
      .catch(() => setBookedSlots([]));
  }, [id, bookingDate]);

  // Check favourite status
  useEffect(() => {
    if (!isAuthenticated || !id) return;
    api
      .get('/favourites')
      .then((res) => {
        setIsFav((res.data.data.favourites || []).some((f) => f.chargingPointId?._id === id));
      })
      .catch(() => {});
  }, [isAuthenticated, id]);

  const handleToggleFav = async () => {
    if (!isAuthenticated) {
      toast.info('Please log in to save favourites.');
      navigate('/login');
      return;
    }
    try {
      if (isFav) {
        await api.delete(`/favourites/${id}`);
        setIsFav(false);
        toast.success('Removed from favourites.');
      } else {
        await api.post('/favourites', { chargingPointId: id });
        setIsFav(true);
        toast.success('Added to favourites.');
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.info('Please log in to request a charging booking.');
      navigate('/login', { state: { from: `/charging/${id}#book` } });
      return;
    }
    if (user.role === 'admin') {
      toast.error('Administrator accounts cannot create customer bookings.');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/bookings', {
        chargingPointId: id,
        vehicleDetails,
        bookingDate,
        startTime,
        endTime,
        requestedUnits: Number(requestedUnits),
        paymentMethod,
        customerNotes,
      });
      toast.success('Booking request submitted! Track its status in your dashboard.');
      navigate(user.role === 'provider' ? '/provider' : '/customer/bookings');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleComplaintSubmit = async (e) => {
    e.preventDefault();
    setComplaintLoading(true);
    try {
      await api.post('/complaints', {
        providerId: station.providerId?._id,
        chargingPointId: station._id,
        subject: complaintSubject,
        description: complaintDesc,
      });
      toast.success('Complaint submitted for admin review.');
      setComplaintOpen(false);
      setComplaintSubject('');
      setComplaintDesc('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setComplaintLoading(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading charging facility details..." />;

  if (error || !station) {
    return (
      <div className="container-page py-16 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-red-500" />
        <h2 className="mt-3 text-xl font-bold text-ink">{error || 'Facility not found'}</h2>
        <Link to="/find-charging" className="btn-primary mt-5">
          Back to Search
        </Link>
      </div>
    );
  }

  const prov = station.providerId;
  const contactPhone = station.contact?.allowed
    ? station.contact.phoneDisplay
    : prov?.publicContactAllowed !== false
    ? prov?.contactNumber
    : null;
  const waUrl = station.contact?.whatsappLink || buildWhatsAppUrl(contactPhone, station.facilityName);
  const telUrl = station.contact?.telLink || buildTelUrl(contactPhone);
  const estCost = calculateChargingCost(requestedUnits, station.pricePerKWh);
  const safety = station.safetyDetails || {};

  return (
    <div className="bg-white py-8 sm:py-12">
      <div className="container-page">
        <Link
          to="/find-charging"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-brand"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Charging Facilities
        </Link>

        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          {/* Left Column: Facility Details */}
          <div className="space-y-6 lg:col-span-7">
            {/* Hero Image Gallery */}
            <div className="card overflow-hidden">
              <div className="relative h-64 w-full bg-gradient-to-br from-brand-soft via-white to-surface-secondary sm:h-80">
                {station.images && station.images.length > 0 ? (
                  <img
                    src={resolveAssetUrl(station.images[0])}
                    alt={station.facilityName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-3 text-brand">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-brand-border bg-white shadow-soft">
                      <Zap className="h-9 w-9 fill-brand/15 text-brand" />
                    </div>
                    <p className="text-sm font-medium text-ink-secondary">{station.facilityType} EV Charging Facility</p>
                  </div>
                )}

                <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                  <StatusBadge status={station.availabilityStatus} />
                  {station.verificationStatus === 'verified' ? (
                    <span className="badge border border-green-200 bg-white text-brand-dark shadow-soft">
                      <BadgeCheck className="h-3.5 w-3.5 text-brand" />
                      Verified Facility
                    </span>
                  ) : (
                    <StatusBadge status={station.verificationStatus} label="Pending Verification" />
                  )}
                </div>

                <button
                  onClick={handleToggleFav}
                  className={`absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border bg-white shadow-soft transition ${
                    isFav ? 'border-red-200 text-red-500' : 'border-line text-ink-secondary hover:text-red-500'
                  }`}
                  aria-label="Toggle favourite"
                >
                  <Heart className={`h-5 w-5 ${isFav ? 'fill-current' : ''}`} />
                </button>
              </div>

              {station.images && station.images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto border-t border-line p-3">
                  {station.images.map((img, i) => (
                    <img
                      key={img}
                      src={resolveAssetUrl(img)}
                      alt={`${station.facilityName} ${i + 1}`}
                      className="h-16 w-24 shrink-0 rounded-lg border border-line object-cover"
                    />
                  ))}
                </div>
              )}

              <div className="p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h1 className="text-2xl font-bold text-ink">{station.facilityName}</h1>
                    <p className="mt-1 text-sm font-medium text-brand-dark">
                      Provided by {prov?.businessName || 'Registered Provider'}
                      {prov?.verificationStatus === 'approved' && ' · Verified Provider'}
                    </p>
                  </div>
                  {station.reviewCount > 0 && (
                    <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-sm font-semibold text-amber-700">
                      <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
                      {station.averageRating.toFixed(1)} ({station.reviewCount})
                    </div>
                  )}
                </div>

                <p className="mt-3 flex items-start gap-2 text-sm text-ink-secondary">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                  <span>
                    {station.address}, {station.area}, {station.city}, {station.district}, {station.state} –{' '}
                    <strong className="text-ink">{station.pinCode}</strong>
                  </span>
                </p>

                {station.description && (
                  <p className="mt-4 text-sm leading-relaxed text-ink-secondary">{station.description}</p>
                )}

                {/* Spec Grid */}
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-line bg-surface-secondary p-3">
                    <p className="text-[11px] text-ink-secondary">Power</p>
                    <p className="text-base font-bold text-ink">{station.powerKW} kW</p>
                  </div>
                  <div className="rounded-xl border border-line bg-surface-secondary p-3">
                    <p className="text-[11px] text-ink-secondary">Tariff</p>
                    <p className="text-base font-bold text-brand">{formatCurrency(station.pricePerKWh)}/kWh</p>
                  </div>
                  <div className="rounded-xl border border-line bg-surface-secondary p-3">
                    <p className="text-[11px] text-ink-secondary">Charging Bays</p>
                    <p className="text-base font-bold text-ink">{station.chargingPointCount}</p>
                  </div>
                  <div className="rounded-xl border border-line bg-surface-secondary p-3">
                    <p className="text-[11px] text-ink-secondary">Parking</p>
                    <p className="text-base font-bold text-ink">{station.parkingAvailable ? 'Available' : 'Limited'}</p>
                  </div>
                </div>

                {/* Connectors & EV Types */}
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">Connectors</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(station.connectorTypes || []).map((c) => (
                        <span key={c} className="badge border border-brand-border bg-brand-soft text-brand-dark">
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">Supported Vehicles</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(station.supportedVehicles || []).map((v) => (
                        <span key={v} className="badge border border-line bg-surface-secondary text-ink">
                          <Car className="h-3 w-3 text-brand" />
                          {v}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-4 text-sm text-ink-secondary">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-brand" />
                    {formatOperatingHours(station.operatingHours)}
                  </span>
                  {station.parkingDetails && (
                    <span className="inline-flex items-center gap-1.5">
                      <ParkingSquare className="h-4 w-4 text-brand" />
                      {station.parkingDetails}
                    </span>
                  )}
                </div>

                {/* Contact Provider Actions */}
                {(waUrl || telUrl) && (
                  <div className="mt-5 grid gap-3 border-t border-line pt-5 sm:grid-cols-2">
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-green-200 bg-brand-soft px-4 py-2.5 text-sm font-semibold text-brand-dark transition hover:bg-green-100"
                      >
                        <MessageCircle className="h-4 w-4" />
                        Chat on WhatsApp
                      </a>
                    )}
                    {telUrl && (
                      <a
                        href={telUrl}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-brand hover:text-brand"
                      >
                        <Phone className="h-4 w-4" />
                        Call {formatPhoneDisplay(contactPhone)}
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Safety & Equipment Details */}
            <div className="card p-6">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-brand" />
                <h2 className="text-lg font-semibold text-ink">Charging Equipment & Safety Details</h2>
              </div>
              <p className="mt-1 text-sm text-ink-secondary">
                Equipment: <strong className="text-ink">{safety.equipmentType || 'Declared EV charger'}</strong>
                {safety.chargerBrandModel ? ` (${safety.chargerBrandModel})` : ''}
              </p>

              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {[
                  { label: 'Dedicated EV Circuit', ok: safety.hasDedicatedCircuit },
                  { label: 'Proper Earthing Installed', ok: safety.hasEarthing },
                  { label: 'MCB / RCCB Protection', ok: safety.hasRccbOrMcb },
                  { label: 'Weather Protection', ok: safety.hasWeatherProtection },
                  { label: 'Property / Society Permission', ok: safety.hasPropertyPermission },
                ].map((item) => (
                  <div
                    key={item.label}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
                      item.ok
                        ? 'border-green-200 bg-brand-soft text-brand-dark'
                        : 'border-line bg-surface-secondary text-ink-secondary'
                    }`}
                  >
                    <CheckCircle2 className={`h-4 w-4 shrink-0 ${item.ok ? 'text-brand' : 'text-slate-300'}`} />
                    {item.label}
                  </div>
                ))}
              </div>
              {safety.safetyNotes && (
                <p className="mt-3 text-xs text-ink-secondary">Notes: {safety.safetyNotes}</p>
              )}
            </div>

            {/* Map (only if real coordinates provided) */}
            <StationMap stations={[station]} height="300px" focusSingle />

            {/* Reviews Section */}
            <div className="card p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-ink">Customer Reviews ({reviews.length})</h2>
                {isAuthenticated && (
                  <button
                    onClick={() => setComplaintOpen(true)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    Report Issue
                  </button>
                )}
              </div>

              {reviews.length === 0 ? (
                <p className="mt-4 text-sm text-ink-secondary">
                  No reviews yet. Reviews can be submitted by EV owners after completing a charging session.
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  {reviews.map((rev) => (
                    <div key={rev._id} className="rounded-xl border border-line bg-surface-secondary p-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-ink">{rev.customerId?.name || 'EV Owner'}</p>
                        <div className="flex items-center gap-0.5 text-amber-500">
                          {Array.from({ length: rev.rating }).map((_, i) => (
                            <Star key={i} className="h-3.5 w-3.5 fill-current" />
                          ))}
                        </div>
                      </div>
                      {rev.comment && <p className="mt-2 text-sm text-ink-secondary">{rev.comment}</p>}
                      <p className="mt-2 text-[11px] text-ink-secondary">{formatDate(rev.createdAt)}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Booking Form */}
          <div id="book" className="lg:col-span-5">
            <div className="card sticky top-20 p-6">
              <div className="flex items-center justify-between border-b border-line pb-4">
                <div>
                  <h2 className="text-lg font-bold text-ink">Request Charging Slot</h2>
                  <p className="text-xs text-ink-secondary">Instant cost estimate · Direct provider confirmation</p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold text-brand">{formatCurrency(station.pricePerKWh)}</p>
                  <p className="text-[11px] text-ink-secondary">per kWh</p>
                </div>
              </div>

              {station.availabilityStatus !== 'available' ? (
                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                  This charging facility is currently{' '}
                  <strong>{station.availabilityStatus.replace('_', ' ')}</strong>. You can still contact the provider if needed.
                </div>
              ) : (
                <form onSubmit={handleBookingSubmit} className="mt-5 space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="label-text">Booking Date</label>
                      <div className="relative">
                        <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
                        <input
                          type="date"
                          required
                          min={getTodayDateString()}
                          className="input-field pl-9"
                          value={bookingDate}
                          onChange={(e) => setBookingDate(e.target.value)}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="label-text">Start Time</label>
                      <input
                        type="time"
                        required
                        className="input-field"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="label-text">End Time</label>
                      <input
                        type="time"
                        required
                        className="input-field"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                      />
                    </div>
                  </div>

                  {bookedSlots.length > 0 && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                      <p className="font-semibold">Booked slots on {bookingDate}:</p>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {bookedSlots.map((s, i) => (
                          <span key={i} className="rounded bg-white px-2 py-0.5 font-medium border border-amber-200">
                            {s.startTime}–{s.endTime}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="label-text">Vehicle Type</label>
                      <select
                        className="input-field"
                        value={vehicleDetails.vehicleType}
                        onChange={(e) => setVehicleDetails({ ...vehicleDetails, vehicleType: e.target.value })}
                      >
                        {VEHICLE_TYPES.map((vt) => (
                          <option key={vt} value={vt}>{vt}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="label-text">Connector</label>
                      <select
                        className="input-field"
                        value={vehicleDetails.connectorType}
                        onChange={(e) => setVehicleDetails({ ...vehicleDetails, connectorType: e.target.value })}
                      >
                        <option value="">Select connector</option>
                        {CONNECTOR_TYPES.map((ct) => (
                          <option key={ct} value={ct}>{ct}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="label-text">Brand & Model</label>
                      <input
                        type="text"
                        className="input-field"
                        placeholder="e.g. Tata Nexon EV"
                        value={vehicleDetails.brand}
                        onChange={(e) => setVehicleDetails({ ...vehicleDetails, brand: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="label-text">Reg. Number (optional)</label>
                      <input
                        type="text"
                        className="input-field uppercase"
                        placeholder="KL07CX4021"
                        value={vehicleDetails.registrationNumber}
                        onChange={(e) =>
                          setVehicleDetails({ ...vehicleDetails, registrationNumber: e.target.value.toUpperCase() })
                        }
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="label-text">Estimated Units (kWh)</label>
                      <input
                        type="number"
                        required
                        min="0.5"
                        max="300"
                        step="0.5"
                        className="input-field"
                        value={requestedUnits}
                        onChange={(e) => setRequestedUnits(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="label-text">Payment Preference</label>
                      <select
                        className="input-field"
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                      >
                        <option value="cash">Cash (Direct)</option>
                        <option value="upi">UPI (Direct Ref.)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="label-text">Notes for Provider (optional)</label>
                    <textarea
                      rows={2}
                      className="input-field"
                      placeholder="Arrival time, adapter requirements, etc."
                      value={customerNotes}
                      onChange={(e) => setCustomerNotes(e.target.value)}
                    />
                  </div>

                  {/* Cost Summary */}
                  <div className="rounded-xl border border-brand-border bg-brand-soft p-4">
                    <div className="flex items-center justify-between text-xs text-ink-secondary">
                      <span>Estimated Electricity</span>
                      <span className="font-medium text-ink">{Number(requestedUnits) || 0} kWh</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-xs text-ink-secondary">
                      <span>Price per Unit</span>
                      <span className="font-medium text-ink">{formatCurrency(station.pricePerKWh)} / kWh</span>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between border-t border-brand-border pt-2.5">
                      <span className="text-sm font-semibold text-brand-dark">Estimated Total</span>
                      <span className="text-xl font-bold text-brand-dark">{formatCurrency(estCost)}</span>
                    </div>
                    <p className="mt-1.5 text-[11px] text-ink-secondary">
                      Final payable amount is calculated from actual units recorded after charging completes.
                    </p>
                  </div>

                  <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                    {submitting ? 'Submitting Request...' : isAuthenticated ? 'Confirm Booking Request' : 'Login & Book Now'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Complaint Modal */}
      <Modal
        open={complaintOpen}
        onClose={() => setComplaintOpen(false)}
        title="Report an Issue or Complaint"
        subtitle={`Facility: ${station.facilityName}`}
      >
        <form onSubmit={handleComplaintSubmit} className="space-y-4">
          <div>
            <label className="label-text">Subject</label>
            <input
              type="text"
              required
              className="input-field"
              placeholder="e.g. Incorrect availability or safety concern"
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
              placeholder="Describe the issue clearly for the admin team..."
              value={complaintDesc}
              onChange={(e) => setComplaintDesc(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setComplaintOpen(false)}>
              Cancel
            </button>
            <button type="submit" disabled={complaintLoading} className="btn-primary">
              {complaintLoading ? 'Submitting...' : 'Submit Complaint'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
