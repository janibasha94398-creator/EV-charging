const crypto = require('crypto');
const Booking = require('../models/Booking');

const BLOCKING_STATUSES = ['accepted', 'confirmed', 'in_progress'];

/**
 * Convert YYYY-MM-DD and HH:mm (IST-agnostic local ISO string normalized to UTC offset +05:30 or exact wall time)
 * to a consistent Date object for slot overlap comparison.
 */
const buildSlotDate = (bookingDate, timeHHMM) => {
  const dateParts = String(bookingDate || '').split('-').map(Number);
  const timeParts = String(timeHHMM || '').split(':').map(Number);
  if (dateParts.length !== 3 || timeParts.length !== 2) return null;
  const [y, m, d] = dateParts;
  const [hh, mm] = timeParts;
  if (
    Number.isNaN(y) || Number.isNaN(m) || Number.isNaN(d) ||
    Number.isNaN(hh) || Number.isNaN(mm) ||
    m < 1 || m > 12 || d < 1 || d > 31 ||
    hh < 0 || hh > 23 || mm < 0 || mm > 59
  ) {
    return null;
  }
  // Treat booking times as IST (+05:30) consistently across servers
  const pad = (n) => String(n).padStart(2, '0');
  const iso = `${y}-${pad(m)}-${pad(d)}T${pad(hh)}:${pad(mm)}:00+05:30`;
  const dt = new Date(iso);
  return Number.isNaN(dt.getTime()) ? null : dt;
};

const generateBookingCode = () => {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  const stamp = Date.now().toString().slice(-5);
  return `CS-${stamp}-${rand}`;
};

/**
 * Calculate charging cost: units * pricePerKWh, rounded to 2 decimal places.
 */
const calculateCost = (units, pricePerKWh) => {
  const u = Number(units) || 0;
  const p = Number(pricePerKWh) || 0;
  return Math.round(u * p * 100) / 100;
};

/**
 * Check how many blocking bookings overlap the requested [startAt, endAt) interval
 * for a given chargingPointId.
 */
const countOverlappingBookings = async ({
  chargingPointId,
  startAt,
  endAt,
  excludeBookingId = null,
  session = null,
}) => {
  const filter = {
    chargingPointId,
    status: { $in: BLOCKING_STATUSES },
    startAt: { $lt: endAt },
    endAt: { $gt: startAt },
  };
  if (excludeBookingId) {
    filter._id = { $ne: excludeBookingId };
  }
  const query = Booking.countDocuments(filter);
  if (session) query.session(session);
  return query;
};

module.exports = {
  BLOCKING_STATUSES,
  buildSlotDate,
  generateBookingCode,
  calculateCost,
  countOverlappingBookings,
};
