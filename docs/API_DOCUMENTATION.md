# ChargeShare — REST API Documentation

Base URL (Development): `http://localhost:5000/api`  
Authentication: Bearer JWT in `Authorization: Bearer <token>` header.

All responses follow a consistent envelope:
```json
{
  "success": true,
  "message": "Optional message",
  "data": {}
}
```

---

## 1. Public & Health Endpoints
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/health` | Public | API health check |
| GET | `/public/overview` | Public | Live MongoDB stats, featured charging points, and real customer reviews |

## 2. Authentication (`/auth`)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/register` | Public | Register `customer` or `provider` (blocks `admin` with 403) |
| POST | `/auth/login` | Public | Authenticate user and return JWT + user + provider profile |
| POST | `/auth/logout` | Public | Stateless logout acknowledgment |
| GET | `/auth/me` | JWT | Fetch authenticated user & provider profile |
| POST | `/auth/forgot-password` | Public | Generate password reset token (emails via SMTP or returns dev preview in non-prod) |
| POST | `/auth/reset-password` | Public | Reset password using valid token |
| POST | `/auth/verify-email` | Public | Verify email using token |

## 3. Users (`/users`)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/users/profile` | JWT | Get logged-in user profile |
| PUT | `/users/profile` | JWT | Update name, phone, address, vehicles |
| POST | `/users/profile/avatar` | JWT | Upload profile avatar (`multipart/form-data`, field: `avatar`) |
| POST | `/users/vehicles` | JWT | Add an EV to profile |
| DELETE | `/users/vehicles/:vehicleId` | JWT | Remove an EV from profile |

## 4. Providers (`/providers`)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/providers/register` | Customer/Provider | Create provider profile (upgrades role to `provider`, sets status `pending`) |
| GET | `/providers/profile` | Provider/Admin | Get own provider profile including uploaded docs |
| PUT | `/providers/profile` | Provider | Update provider profile details |
| POST | `/providers/documents` | Provider | Upload private verification docs (`multipart/form-data`, field: `documents`) |
| GET | `/providers/dashboard` | Provider | KPIs, earnings, energy delivered, recent bookings & reviews |
| GET | `/providers/reviews` | Provider | All customer reviews for provider's facilities |

## 5. Charging Points (`/charging-points`)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/charging-points` | Public | Search & filter (`q`, `pinCode`, `state`, `district`, `city`, `area`, `vehicleType`, `connectorType`, `minPrice`, `maxPrice`, `minPower`, `availability`, `verifiedOnly`, `minRating`, `lat`, `lng`, `radiusKm`, `sortBy`, `page`, `limit`) |
| GET | `/charging-points/my-facilities` | Provider | List provider's own facilities |
| GET | `/charging-points/:id` | Public | Facility details, safety checklist, contact links & reviews |
| POST | `/charging-points` | Provider | Create facility (`multipart/form-data`, images up to 5) |
| PUT | `/charging-points/:id` | Owner/Admin | Update facility |
| PATCH | `/charging-points/:id/availability` | Owner/Admin | Toggle `available`, `unavailable`, `temporarily_closed` |
| DELETE | `/charging-points/:id` | Owner/Admin | Deactivate facility (`?hard=true` admin permanent delete) |

## 6. Bookings (`/bookings`)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/bookings/slots/:chargingPointId?date=YYYY-MM-DD` | Public | Occupied time slots for conflict-aware UI |
| POST | `/bookings` | Customer/Provider | Request charging slot (checks overlap & calculates cost server-side) |
| GET | `/bookings/my-bookings` | JWT | Customer's bookings |
| GET | `/bookings/provider-bookings` | Provider | Incoming bookings for provider |
| GET | `/bookings/:id` | Owner/Admin | Single booking detail |
| PATCH | `/bookings/:id/status` | Provider/Admin | `accepted`, `confirmed`, or `rejected` (atomic overlap check!) |
| PATCH | `/bookings/:id/cancel` | Owner/Admin | Cancel pending/accepted/confirmed booking |
| PATCH | `/bookings/:id/payment` | Owner/Admin | Record cash/UPI payment ref; only provider/admin can mark `paid` |

## 7. Charging Sessions (`/sessions`)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/sessions/start` | Provider | Start session for accepted/confirmed booking |
| POST | `/sessions/complete` | Provider | Complete session, record `consumedUnits`, compute `totalCost` (`manual_provider_entry`) |
| GET | `/sessions/history` | JWT | Role-scoped session history |

## 8. Reviews, Favourites, Notifications & Complaints
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/reviews` | JWT | Submit rating (1–5) & comment for own completed booking |
| GET | `/reviews/:chargingPointId` | Public | Get reviews for a charging facility |
| GET | `/reviews/my/submitted` | JWT | Reviews submitted by current user |
| POST | `/favourites` | JWT | Save charging facility |
| GET | `/favourites` | JWT | List saved facilities |
| DELETE | `/favourites/:id` | JWT | Remove favourite (by favourite `_id` or `chargingPointId`) |
| GET | `/notifications` | JWT | List user notifications & unread count |
| PATCH | `/notifications/:id/read` | JWT | Mark single notification read |
| PATCH | `/notifications/read-all` | JWT | Mark all read |
| POST | `/complaints` | JWT | Submit complaint |
| GET | `/complaints/my-complaints` | JWT | List user's own complaints |

## 9. Administrator (`/admin` — Admin role only)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/admin/dashboard` | Platform KPIs & recent activity |
| GET | `/admin/users` | Paginated user list & filters |
| PATCH | `/admin/users/:id/status` | Suspend / activate user account |
| GET | `/admin/providers` | Providers including private verification documents |
| PATCH | `/admin/providers/:id/verification` | Approve / reject / suspend provider & optionally verify facilities |
| GET | `/admin/documents/:filename` | Secure download of private verification document |
| GET | `/admin/charging-points` | All charging points for moderation |
| PATCH | `/admin/charging-points/:id/verification` | Verify / reject / disable / restore facility |
| GET | `/admin/bookings` | All platform bookings |
| GET | `/admin/complaints` | All complaints |
| PATCH | `/admin/complaints/:id` | Update complaint status & save admin response |
