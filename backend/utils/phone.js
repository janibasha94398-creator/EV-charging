/**
 * Normalize Indian phone numbers to digits-only format with country code 91.
 * Returns null if the number is invalid.
 */
const normalizePhone = (raw) => {
  if (!raw || typeof raw !== 'string') return null;
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) {
    return `91${digits}`;
  }
  if (digits.length === 12 && /^91[6-9]\d{9}$/.test(digits)) {
    return digits;
  }
  if (digits.length >= 10 && digits.length <= 15) {
    return digits;
  }
  return null;
};

const formatTelLink = (raw) => {
  const normalized = normalizePhone(raw);
  return normalized ? `tel:+${normalized}` : null;
};

const formatWhatsAppLink = (raw, message) => {
  const normalized = normalizePhone(raw);
  if (!normalized) return null;
  const text = encodeURIComponent(
    message ||
      'Hello, I found your charging facility on ChargeShare. I would like to know about charging availability and booking.'
  );
  return `https://wa.me/${normalized}?text=${text}`;
};

const isValidIndianPinCode = (pin) => /^[1-9]\d{5}$/.test(String(pin || '').trim());

const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim().toLowerCase());

module.exports = {
  normalizePhone,
  formatTelLink,
  formatWhatsAppLink,
  isValidIndianPinCode,
  isValidEmail,
};
