const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');

const {
  normalizePhone,
  formatTelLink,
  formatWhatsAppLink,
  isValidIndianPinCode,
  isValidEmail,
} = require('../utils/phone');
const { getPagination, buildPaginationMeta, escapeRegex } = require('../utils/pagination');
const { signToken, verifyToken } = require('../utils/token');
const { buildSlotDate, calculateCost, generateBookingCode } = require('../services/bookingService');

describe('ChargeShare Phone & WhatsApp Utilities', () => {
  it('normalizes 10-digit Indian mobile numbers with country code 91', () => {
    assert.equal(normalizePhone('9845011223'), '919845011223');
    assert.equal(normalizePhone('+91 98450-11223'), '919845011223');
    assert.equal(normalizePhone('12345'), null);
  });

  it('generates valid tel: and wa.me links dynamically', () => {
    assert.equal(formatTelLink('9447112233'), 'tel:+919447112233');
    const wa = formatWhatsAppLink('9447112233', 'Hello ChargeShare');
    assert.ok(wa.startsWith('https://wa.me/919447112233?text='));
    assert.ok(wa.includes(encodeURIComponent('Hello ChargeShare')));
  });

  it('validates Indian 6-digit PIN codes and emails', () => {
    assert.equal(isValidIndianPinCode('682024'), true);
    assert.equal(isValidIndianPinCode('082024'), false);
    assert.equal(isValidIndianPinCode('68202'), false);
    assert.equal(isValidEmail('user@example.com'), true);
    assert.equal(isValidEmail('not-an-email'), false);
  });
});

describe('ChargeShare Charging Cost & Slot Service', () => {
  it('calculates charging cost accurately (20 kWh × ₹8 = ₹160)', () => {
    assert.equal(calculateCost(20, 8), 160);
    assert.equal(calculateCost(18.5, 10), 185);
    assert.equal(calculateCost(12.345, 9), 111.11);
  });

  it('builds consistent IST slot Date objects for overlap comparison', () => {
    const start = buildSlotDate('2026-12-30', '10:00');
    const end = buildSlotDate('2026-12-30', '12:30');
    assert.ok(start instanceof Date);
    assert.ok(end > start);
    assert.equal(buildSlotDate('invalid', '10:00'), null);
    assert.equal(buildSlotDate('2026-12-30', '25:99'), null);
  });

  it('generates unique booking codes starting with CS-', () => {
    const c1 = generateBookingCode();
    const c2 = generateBookingCode();
    assert.ok(c1.startsWith('CS-'));
    assert.notEqual(c1, c2);
  });
});

describe('ChargeShare Security Helpers (JWT & bcrypt)', () => {
  it('signs and verifies JWT payload containing user id and role', () => {
    const token = signToken({ _id: '507f1f77bcf86cd799439011', role: 'provider' });
    const decoded = verifyToken(token);
    assert.equal(decoded.id, '507f1f77bcf86cd799439011');
    assert.equal(decoded.role, 'provider');
  });

  it('hashes and verifies passwords with bcryptjs', async () => {
    const hash = await bcrypt.hash('StrongPass@123', 10);
    assert.notEqual(hash, 'StrongPass@123');
    assert.equal(await bcrypt.compare('StrongPass@123', hash), true);
    assert.equal(await bcrypt.compare('WrongPass', hash), false);
  });
});

describe('ChargeShare Pagination & Regex Sanitization', () => {
  it('computes safe pagination limits and metadata', () => {
    const p = getPagination({ page: '2', limit: '10' });
    assert.equal(p.skip, 10);
    const meta = buildPaginationMeta(25, p.page, p.limit);
    assert.equal(meta.totalPages, 3);
    assert.equal(meta.hasNextPage, true);
    assert.equal(meta.hasPrevPage, true);
  });

  it('escapes regex metacharacters for safe MongoDB partial search', () => {
    assert.equal(escapeRegex('a.b(c)+[d]'), 'a\\.b\\(c\\)\\+\\[d\\]');
  });
});
