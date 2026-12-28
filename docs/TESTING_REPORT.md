# ChargeShare — Testing Report

Date: 2026-12-28  
Environment: Windows 11, Node.js v24.21.0, npm 11.19.0

> **Honesty Note**: Local MongoDB (`mongod`) is not installed on this development workstation. Therefore, automated unit tests, Express module loading, HTTP security smoke tests, and the Vite production build were executed and verified directly; end-to-end MongoDB-persisted workflow tests are documented below as ready to run once MongoDB (local or Atlas) is connected.

---

## 1. Automated Verification Executed

### A. Backend Unit Tests (`npm --prefix backend test`)
Result: **10 / 10 PASSED** (`duration: 1.77s`)

| Test Suite | Test Case | Status |
|------------|-----------|--------|
| Phone & WhatsApp Utilities | Normalizes 10-digit Indian numbers to `91XXXXXXXXXX` and rejects invalid input | PASS |
| Phone & WhatsApp Utilities | Generates dynamic `tel:+91...` and `https://wa.me/...` links | PASS |
| Phone & WhatsApp Utilities | Validates Indian 6-digit PIN codes and email format | PASS |
| Charging Cost & Slot Service | Computes `20 kWh × ₹8 = ₹160`, `18.5 × 10 = ₹185`, decimal rounding | PASS |
| Charging Cost & Slot Service | Builds consistent IST slot `Date` objects & rejects invalid date/time | PASS |
| Charging Cost & Slot Service | Generates unique `CS-` booking codes | PASS |
| Security Helpers | Signs & verifies JWT containing user `id` and `role` | PASS |
| Security Helpers | Hashes & verifies passwords using `bcryptjs` | PASS |
| Pagination & Regex | Computes skip/limit/meta and escapes regex metacharacters safely | PASS |

### B. Backend Express Loading & HTTP Smoke Test
Result: **ALL PASSED**
- `require('./backend/server.js')` loaded all 9 Mongoose models, 12 controllers, 12 route modules, and middleware with **0 errors**.
- `GET /api/health` → `200 OK`
- `GET /api/admin/dashboard` (unauthenticated) → `401 Unauthorized`
- `GET /api/bookings/my-bookings` (unauthenticated) → `401 Unauthorized`
- `POST /api/auth/register` with `role: "admin"` → `403 Forbidden` (*"Administrator accounts cannot be created via public registration."*)
- `GET /api/does-not-exist` → `404 Not Found`

### C. Frontend Production Build (`npm --prefix frontend run build`)
Result: **PASS**
- Initial build caught a relative import depth typo in `DashboardLayout.jsx` (`../../context/AuthContext` → `../context/AuthContext`), which was fixed immediately.
- Subsequent Vite production build transformed **1,690 modules** cleanly in **8.92s** (`dist/index.html`, CSS bundle `50.17 kB`, JS bundle `606.55 kB`, 0 errors).

---

## 2. Live MongoDB Atlas Verification Executed (2026-12-28)
Database: `ac-y0nvwoq-shard-00-00.vc2iegn.mongodb.net/chargeshare`

| Check | Endpoint / Command | Result |
|-------|--------------------|--------|
| Seed Script | `npm run seed` | **PASS** — Created admin, 2 customers, 4 providers (3 approved, 1 pending), 6 charging points, 3 bookings, 2 sessions, 2 reviews, 1 favourite, 3 notifications, 1 complaint |
| Public Overview | `GET /api/public/overview` | **200 OK** — `totalFacilities: 6`, `verifiedProviders: 3`, `totalCustomers: 2`, `completedSessions: 2`, `citiesCovered: 4` |
| PIN Code Search | `GET /api/charging-points?pinCode=682024` | **200 OK** — Returned `GreenDrive 7.4kW Carport Wallbox` |
| Customer Login | `POST /api/auth/login` (`arjun.customer@chargeshare.dev`) | **200 OK** — Role `customer` |
| Provider Dashboard | `GET /api/providers/dashboard` (`suresh.provider@chargeshare.dev`) | **200 OK** — `2` facilities, `₹185` earnings, `18.5 kWh` |
| Admin Dashboard | `GET /api/admin/dashboard` (`admin@chargeshare.dev`) | **200 OK** — `2` customers, `4` providers (`1` pending), `6` facilities (`5` verified), `₹521` paid revenue, `42.5 kWh`, `1` open complaint |

> *Note on Windows / Node v24 DNS*: Using the standard direct Atlas replica-set URI (`mongodb://...`) in `backend/.env` avoids Node v24 `querySrv EBADRESP` issues on `mongodb+srv://` lookups.

## 3. Manual Browser UI E2E Checklist
- [ ] Customer registration, login, logout, and refresh session persistence.
- [ ] Provider registration, profile setup, private verification doc upload.
- [ ] Add multiple charging facilities with photos and safety declarations.
- [ ] Search by 6-digit PIN code (`682024`), area (`Edappally`), city (`Kochi`), connector, and availability.
- [ ] Change facility availability (`available` → `temporarily_closed`).
- [ ] Create booking request, verify estimated cost calculation.
- [ ] Provider accepts/rejects booking; attempt accepting an overlapping slot and verify HTTP `409 Conflict`.
- [ ] Start session, complete session with manual consumed kWh entry, verify final cost matches `units × rate`.
- [ ] Verify WhatsApp (`wa.me`) and `tel:` buttons use the registered provider's number.
- [ ] Submit rating/review on completed booking and confirm station average rating updates.
- [ ] Admin login, verify pending provider (`vikram.provider@chargeshare.dev`), review private doc download.
- [ ] Admin resolves open complaint and verifies customer receives notification.
