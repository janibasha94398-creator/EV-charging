# ChargeShare — Peer-to-Peer EV Charging Platform

> **Charge Anywhere. Share Everywhere.**  
> A full-stack MERN (MongoDB, Express.js, React.js, Node.js) web application connecting EV owners with verified individuals and businesses offering suitable EV charging facilities across India.

---

## Key Features

- **Unified Role-Based Web Application**: Three distinct dashboards (`Customer / EV Owner`, `Provider / Electricity Sharer`, and `Admin`).
- **Location-Based Charging Search**: Exact and partial search by State, District, City, Area/Locality, 6-digit Indian PIN code, plus optional GPS radius search and OpenStreetMap (Leaflet) map view for provider-supplied coordinates.
- **Safety-First Provider Verification**: Providers must declare installed charging equipment, dedicated circuit, earthing, MCB/RCCB protection, and property permissions, and upload private verification documents reviewed exclusively by administrators.
- **Booking & Anti-Double-Booking System**: Real slot booking with server-side overlap prevention respecting facility bay count (`chargingPointCount`), status transitions (`pending` → `accepted`/`confirmed` → `in_progress` → `completed` / `rejected` / `cancelled`).
- **Transparent Charging Cost Calculator**: `Total Cost = Consumed Units (kWh) × Price per kWh`, clearly distinguishing estimated consumption from manually recorded provider readings.
- **Dynamic WhatsApp & Phone Integration**: Generated from registered provider phone numbers (`https://wa.me/...` and `tel:+91...`).
- **Reviews, Favourites, Complaints & Notifications**: Real database-backed feedback only from completed bookings.
- **Security Hardened**: JWT authentication, `bcryptjs` hashing, strict blocking of admin self-registration, Helmet headers, CORS, rate limiting, ownership checks, and private document isolation.

---

## Technology Stack

| Layer | Technologies |
|-------|-------------|
| **Frontend** | React.js 18, Vite 6, JavaScript, Tailwind CSS 3, React Router DOM 6, Axios, Lucide React, Leaflet (OpenStreetMap) |
| **Backend** | Node.js, Express.js 4, REST API, JWT, bcryptjs, Helmet, CORS, Express Rate Limit, Multer, Nodemailer (optional) |
| **Database** | MongoDB, Mongoose ODM 8 |

---

## Folder Structure

```text
chargeshare/
├── backend/
│   ├── config/          # Environment & MongoDB connection
│   ├── controllers/     # Business logic for 12 REST modules
│   ├── middleware/      # Auth, RBAC, upload restrictions, rate limits, error handler
│   ├── models/          # 9 Mongoose schemas
│   ├── routes/          # Express route modules
│   ├── scripts/         # createAdmin.js & development seed.js
│   ├── services/        # Booking conflict guard, notifications, optional SMTP
│   ├── tests/           # Node test runner unit tests
│   ├── uploads/         # Public facility/avatar images & private verification docs
│   ├── utils/           # Phone/WhatsApp, pagination, JWT, AppError
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/  # Reusable UI, cards, cost calculator, Leaflet map
│   │   ├── context/     # AuthContext & ToastContext
│   │   ├── hooks/       # useDebounce
│   │   ├── layouts/     # MainLayout & DashboardLayout
│   │   ├── pages/       # Public, Auth, Customer, Provider, Admin pages
│   │   ├── services/    # Axios instance & error/asset helpers
│   │   ├── utils/       # Constants, currency/date formatters, WhatsApp links
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── docs/
│   ├── PROJECT_DOCUMENTATION.md
│   ├── API_DOCUMENTATION.md
│   ├── TESTING_REPORT.md
│   └── USER_MANUAL.md
├── .gitignore
└── README.md
```

---

## Installation & Setup

### Prerequisites
- Node.js >= 18 (tested on Node v24.21.0)
- npm >= 9
- **MongoDB**: Either [MongoDB Community Server](https://www.mongodb.com/try/download/community) running locally (`mongodb://127.0.0.1:27017/chargeshare`) or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster URI.

### 1. Install Dependencies
```bash
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure Environment Variables
Copy the example files and update values:
```bash
# Backend
cp backend/.env.example backend/.env

# Frontend (optional; Vite proxy forwards /api automatically in dev)
cp frontend/.env.example frontend/.env
```

Required backend variables in `backend/.env`:
- `MONGODB_URI`: Your MongoDB connection string
- `JWT_SECRET`: Strong random secret (at least 32 characters)
- `CLIENT_URL`: Frontend origin (`http://localhost:5173`)
- `PORT`: Backend port (`5000`)

### 3. Seed Development Data (Optional — Development Only)
```bash
cd backend
npm run seed
```

Development seed accounts created by `npm run seed` (do **not** use in production):
| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@chargeshare.dev` | `Admin@12345` |
| Customer | `arjun.customer@chargeshare.dev` | `Customer@12345` |
| Customer | `priya.customer@chargeshare.dev` | `Customer@12345` |
| Provider (Approved) | `suresh.provider@chargeshare.dev` | `Provider@12345` |
| Provider (Approved) | `ramesh.provider@chargeshare.dev` | `Provider@12345` |
| Provider (Pending) | `vikram.provider@chargeshare.dev` | `Provider@12345` |

### 4. Create a Production Admin Account
Public registration strictly blocks `role: "admin"`. To create or update an admin securely:
1. Set `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PHONE`, and `ADMIN_PASSWORD` in `backend/.env`.
2. Run:
```bash
cd backend
npm run create-admin
```

### 5. Run the Application
In two separate terminals:
```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 — Frontend Web App (http://localhost:5173)
cd frontend
npm run dev
```

### 6. Build & Run Tests
```bash
# Backend unit tests
cd backend && npm test

# Frontend production build
cd frontend && npm run build
```

---

## Documentation Index
- [Project Report & Architecture Diagrams](./docs/PROJECT_DOCUMENTATION.md)
- [REST API Documentation](./docs/API_DOCUMENTATION.md)
- [Testing Report](./docs/TESTING_REPORT.md)
- [User Manual (Customer, Provider, Admin)](./docs/USER_MANUAL.md)

---

## Deployment Overview
- **Database**: MongoDB Atlas (enable IP allowlist / VPC peering, use least-privilege DB user).
- **Backend**: Deploy `backend/` to Render, Railway, or a Linux VPS with `NODE_ENV=production`, strong `JWT_SECRET`, `MONGODB_URI`, and `CLIENT_URL` pointing to your deployed frontend domain. Run `npm run create-admin` once.
- **Frontend**: Set `VITE_API_URL=https://your-api-domain.com/api`, run `npm run build`, and deploy `frontend/dist` to Vercel or Netlify with SPA rewrite rule (`/* → /index.html`).
