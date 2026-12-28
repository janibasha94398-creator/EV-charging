export const normalizePhone = (raw) => {
  if (!raw) return null;
  const digits = String(raw).replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) return `91${digits}`;
  if (digits.length === 12 && /^91[6-9]\d{9}$/.test(digits)) return digits;
  if (digits.length >= 10 && digits.length <= 15) return digits;
  return null;
};

export const buildWhatsAppUrl = (phone, facilityName = '') => {
  const normalized = normalizePhone(phone);
  if (!normalized) return null;
  const msg = facilityName
    ? `Hello, I found your charging facility "${facilityName}" on ChargeShare. I would like to know about charging availability and booking.`
    : 'Hello, I found your charging facility on ChargeShare. I would like to know about charging availability and booking.';
  return `https://wa.me/${normalized}?text=${encodeURIComponent(msg)}`;
};

export const buildTelUrl = (phone) => {
  const normalized = normalizePhone(phone);
  return normalized ? `tel:+${normalized}` : null;
};

export const formatPhoneDisplay = (phone) => {
  const normalized = normalizePhone(phone);
  if (!normalized) return '';
  if (normalized.length === 12 && normalized.startsWith('91')) {
    return `+91 ${normalized.slice(2, 7)} ${normalized.slice(7)}`;
  }
  return `+${normalized}`;
};
