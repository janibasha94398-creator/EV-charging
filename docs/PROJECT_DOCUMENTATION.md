# ChargeShare — B.Tech Major Project Documentation

## 1. Project Abstract
**ChargeShare** is a web-based Peer-to-Peer (P2P) Electric Vehicle (EV) charging platform built using the MERN stack (MongoDB, Express.js, React.js, Node.js). Designed for the Indian mobility landscape where public EV charging infrastructure remains unevenly distributed, ChargeShare enables verified individuals, residences, apartments, shops, offices, and commercial properties with suitable EV charging equipment to share their facilities with EV owners.

The platform provides three role-based experiences—Customer (EV Owner), Provider (Electricity Sharer), and Administrator—inside a unified, mobile-responsive white-and-green web interface. Core capabilities include location-based search (State, District, City, Area, 6-digit PIN code, optional GPS/OpenStreetMap view), equipment safety declarations and private document verification, anti-double-booking slot management, transparent kWh-based charging cost estimation, dynamic WhatsApp/phone contact integration, completed-booking-only reviews, favourites, notifications, and complaint moderation.

---

## 2. Problem Statement
Electric vehicle adoption across India is growing rapidly across two-wheelers, three-wheelers, and four-wheelers. However:
1. Public EV charging stations are concentrated in major metropolitan corridors and are often unavailable in Tier-2/Tier-3 cities, residential neighbourhoods, and rural routes.
2. Range anxiety prevents potential EV buyers from confidently undertaking longer or unfamiliar trips.
3. Existing private and commercial EV chargers sit idle for large parts of the day without a structured discovery, booking, safety-verification, or billing workflow.
4. Informal sharing without safety checks or slot scheduling risks electrical hazards (using unsuited ordinary sockets), double-booking conflicts, and opaque pricing disputes.

---

## 3. Proposed System
ChargeShare solves these gaps with a structured, safety-first P2P EV charging ecosystem:
- **Structured Discovery**: EV owners locate registered chargers by exact or partial State, District, City, Area, and PIN code, filtered by connector, EV type, price per kWh, power (kW), availability, verification, and rating.
- **Safety & Verification Governance**: Ordinary household sockets are not automatically approved. Providers must declare charging equipment type, dedicated circuit, earthing, MCB/RCCB protection, weather protection, and property permissions. Private verification documents are reviewed exclusively by administrators before a Verified badge is granted.
- **Conflict-Free Slot Booking**: Server-side atomic slot checks prevent overlapping accepted/confirmed/in-progress bookings beyond a facility's charging bay capacity.
- **Transparent Billing**: Formula-driven cost estimation (`Total = kWh × ₹/kWh`) clearly separates estimated units from manually entered actual session readings.
- **Direct Communication**: Dynamic WhatsApp click-to-chat and `tel:` call links generated from verified registered provider numbers.

---

## 4. System Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend (React + Vite + Tailwind CSS)"]
        UI["Public Pages & Landing"]
        CD["Customer Dashboard"]
        PD["Provider Dashboard"]
        AD["Admin Dashboard"]
        MAP["OpenStreetMap + Leaflet"]
    end

    subgraph Server["Backend (Node.js + Express REST API)"]
        SEC["Helmet · CORS · Rate Limiter"]
        AUTH["JWT & RBAC Middleware"]
        CTRL["Controllers & Services"]
        UPL["Multer Upload (Public & Private)"]
        MAIL["Optional SMTP (Nodemailer)"]
    end

    subgraph DB["Database (MongoDB + Mongoose)"]
        COL["9 Collections + Indexes (2dsphere, Compound, Text)"]
    end

    EXT["WhatsApp wa.me & tel: Links"]

    Client -->|"Axios HTTPS + Bearer JWT"| SEC
    SEC --> AUTH --> CTRL
    CTRL --> COL
    CTRL --> UPL
    CTRL --> MAIL
    Client -->|"Click-to-Chat / Call"| EXT
    MAP -->|"Tiles"| OSM["OpenStreetMap Tile Server"]
```

---

## 5. Database Design (MongoDB Collections)

1. **`users`**: Core account store (`name`, `email` unique, `phone`, `passwordHash` hidden by default, `role`: `customer|provider|admin`, `address`, `vehicles[]`, `isActive`, `isEmailVerified`, password-reset & verification hashed tokens).
2. **`providers`**: Provider profile (`userId` unique ref, `businessName`, `contactNumber`, `publicContactAllowed`, `upiId`, full Indian address + `pinCode`, `verificationStatus`, `verificationDocuments[]` with `select: false` so never leaked publicly).
3. **`chargingpoints`**: Charging facilities (`providerId` ref, `facilityName`, `facilityType`, address + `pinCode`, optional GeoJSON `locationCoordinates` with sparse `2dsphere` index, `connectorTypes[]`, `supportedVehicles[]`, `powerKW`, `pricePerKWh`, `operatingHours`, `parkingAvailable`, `chargingPointCount`, `safetyDetails`, `images[]`, `availabilityStatus`, `verificationStatus`, `isActive`, `averageRating`, `reviewCount`).
4. **`bookings`**: Slot reservations (`bookingCode` unique, `customerId`, `providerId`, `chargingPointId`, `vehicleDetails`, `bookingDate`, `startTime`, `endTime`, `startAt`, `endAt`, `requestedUnits`, `pricePerKWhSnapshot`, `estimatedCost`, `finalUnits`, `finalCost`, `measurementType`, `status`, `paymentMethod`, `paymentReference`, `paymentStatus`).
5. **`chargingsessions`**: Active/completed session logs (`bookingId` unique ref, `chargingPointId`, `customerId`, `providerId`, `startTime`, `endTime`, `consumedUnits`, `pricePerKWh`, `totalCost`, `measurementType`, `status`).
6. **`reviews`**: Post-session ratings (`customerId`, `providerId`, `chargingPointId`, `bookingId` unique ref, `rating` 1–5, `comment`).
7. **`favourites`**: Saved stations (`customerId`, `chargingPointId` compound unique index).
8. **`notifications`**: In-app alerts (`userId`, `title`, `message`, `type`, `relatedId`, `isRead`).
9. **`complaints`**: Safety/service disputes (`customerId`, `providerId`, `chargingPointId`, `bookingId`, `subject`, `description`, `status`, `adminResponse`, `resolvedBy`, `resolvedAt`).

---

## 6. ER-Style Data Relationship Diagram

```mermaid
erDiagram
    USER ||--o| PROVIDER : "registers as"
    USER ||--o{ BOOKING : "places"
    USER ||--o{ REVIEW : "writes"
    USER ||--o{ FAVOURITE : "saves"
    USER ||--o{ NOTIFICATION : "receives"
    USER ||--o{ COMPLAINT : "submits"

    PROVIDER ||--o{ CHARGING_POINT : "owns"
    PROVIDER ||--o{ BOOKING : "receives"
    PROVIDER ||--o{ CHARGING_SESSION : "manages"

    CHARGING_POINT ||--o{ BOOKING : "scheduled for"
    CHARGING_POINT ||--o{ REVIEW : "rated by"
    CHARGING_POINT ||--o{ FAVOURITE : "bookmarked in"
    CHARGING_POINT ||--o{ CHARGING_SESSION : "hosts"

    BOOKING ||--o| CHARGING_SESSION : "initiates"
    BOOKING ||--o| REVIEW : "allows 1"
    BOOKING ||--o{ COMPLAINT : "referenced by"
```

---

## 7. Use-Case Diagram

```mermaid
flowchart LR
    C(("Customer / EV Owner"))
    P(("Provider / Sharer"))
    A(("Administrator"))

    subgraph ChargeShare Platform
        UC1["Register / Login / Reset Password"]
        UC2["Search & Filter Stations (PIN / City / GPS)"]
        UC3["Contact Provider (WhatsApp / Call)"]
        UC4["Request & Track Slot Bookings"]
        UC5["Manage Vehicles & Favourites"]
        UC6["Submit Review & Complaint"]
        UC7["Register Provider & Upload Safety Docs"]
        UC8["Add / Edit / Toggle Charging Facilities"]
        UC9["Accept / Reject Bookings"]
        UC10["Start & Complete Session (Record kWh)"]
        UC11["Verify Providers & Review Documents"]
        UC12["Moderate Facilities & Users"]
        UC13["Resolve Complaints & View Analytics"]
    end

    C --- UC1
    C --- UC2
    C --- UC3
    C --- UC4
    C --- UC5
    C --- UC6

    P --- UC1
    P --- UC7
    P --- UC8
    P --- UC9
    P --- UC10

    A --- UC1
    A --- UC11
    A --- UC12
    A --- UC13
```

---

## 8. Data Flow Diagram (Level 1)

```mermaid
flowchart TD
    Guest["Guest / Customer"] -->|"PIN/City Query"| P1["1.0 Search & Discovery"]
    P1 -->|"Query + Indexes"| D1[("ChargingPoints & Providers")]
    D1 -->|"Verified Public Data"| P1
    P1 -->|"Cards + Map + Contact Links"| Guest

    Guest -->|"Slot + Vehicle + kWh"| P2["2.0 Booking & Conflict Guard"]
    P2 -->|"Check Overlaps"| D2[("Bookings")]
    P2 -->|"Notify"| D3[("Notifications")]

    Provider["Provider"] -->|"Accept / Reject / Start / kWh"| P3["3.0 Session & Billing Engine"]
    P3 -->|"Update Units & Cost"| D4[("ChargingSessions & Bookings")]
    P3 -->|"Final Cost Summary"| Guest

    Provider -->|"Profile + Docs"| P4["4.0 Verification & Moderation"]
    Admin["Administrator"] -->|"Approve / Reject / Suspend"| P4
    P4 -->|"Update Status"| D1
```

---

## 9. Security Architecture
- **Password Security**: `bcryptjs` salted hashing (cost 12 for registration/reset/admin creation). Password hashes have `select: false`.
- **No Admin Self-Registration**: `POST /api/auth/register` explicitly rejects `role: "admin"` with HTTP `403`. Admins are created solely via server-side script `npm run create-admin`.
- **Private Document Isolation**: Verification documents are saved in `backend/uploads/documents/` which is **not** mounted with `express.static`. They can only be streamed through authenticated `GET /api/admin/documents/:filename` with path-traversal protection (`path.basename`).
- **Authorization & Ownership**: Every mutation verifies JWT validity, account `isActive` flag, role membership, and record ownership.
- **Hardening**: Helmet HTTP headers, strict CORS allowlist in production, Express rate limiting (`authLimiter`, `sensitiveLimiter`, `apiLimiter`), Multer MIME/extension/size restrictions.
- **Payment Integrity**: Supports direct Cash/UPI reference recording for Phase 1. Future payment gateway integrations must verify transaction signatures server-side before marking payments paid.

---

## 10. Future Enhancements
1. **Payment Gateway Integration**: Razorpay / Cashfree webhook-verified online checkout with escrow/payout splits.
2. **OCPP / Smart Meter Integration**: Automatic kWh telemetry from OCPP 1.6J/2.0.1 chargers to upgrade sessions from `manual_provider_entry` to `meter_verified`.
3. **Real-Time Slot Notifications**: Socket.IO / Web Push updates for instant booking acceptance and live session tracking.
4. **Automated Route Planner**: Multi-stop EV charging suggestions along highways.
5. **Email/SMS OTP Verification**: Integrated transactional email and SMS OTP flows.
