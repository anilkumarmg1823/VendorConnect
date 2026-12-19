# VendorConnect — Local Vendor Digital Marketplace

**VendorConnect** is a complete, full-stack, open-source community marketplace connecting local vendors with nearby customers. Built with **React, TypeScript, Vite, Tailwind CSS, Express.js, Prisma ORM, SQLite, Leaflet/OpenStreetMap, Socket.IO**, and a **Kannada/English Web Speech API voice assistant**.

Zero paid APIs, cloud databases, or external subscriptions are required to run VendorConnect locally.

---

## 1. Project Overview

Small neighborhood vendors (vegetable carts, fruit stalls, dairy booths, grain shops, bakeries, and spice stores) often lack a simple digital storefront to publish daily prices, remaining stock, and end-of-day clearance discounts. VendorConnect bridges that gap with:

- Real-time local vendor discovery on interactive OpenStreetMap maps.
- Cross-vendor price comparison with incompatible measurement-unit warnings.
- Direct customer-to-vendor enquiries and response threads.
- Auto-expiring end-of-day discount offers to reduce spoilage.
- A confirmation-first **Kannada (`kn-IN`) & English (`en-IN`) voice assistant** for effortless stock and price updates.
- Role-based dashboards with Recharts analytics for Customers, Vendors, and Administrators.

## 2. Project Objectives

1. Digitize local shops with zero paid infrastructure overhead.
2. Enable distance-ranked vendor discovery using the Haversine formula.
3. Promote transparent pricing through side-by-side vendor product comparison.
4. Provide structured enquiry communication between customers and vendors.
5. Support regional-language accessibility via Kannada voice commands with mandatory vendor confirmation.
6. Enforce marketplace trust through admin vendor approval workflows and RBAC.

## 3. Core Features

| Area | Implemented Capabilities |
| --- | --- |
| **Authentication & RBAC** | Customer & vendor registration, login/logout, JWT auth, bcrypt hashing, protected routes, role guards (`CUSTOMER`, `VENDOR`, `ADMIN`). |
| **Vendor Management** | Shop onboarding (`PENDING`/`APPROVED`/`REJECTED`), profile editor, local logo/banner uploads (`backend/uploads/`), opening hours, GPS coordinates. |
| **Product Management** | Full CRUD, bilingual English + Kannada names, unit of measurement, stock quantity, status (`AVAILABLE`, `LIMITED_STOCK`, `OUT_OF_STOCK`), quick inline daily availability board, audit history (`ProductAvailabilityHistory`). |
| **Nearby Discovery** | Leaflet + OpenStreetMap map, browser geolocation with graceful permission-denial fallback, manual lat/lng input, area presets, radius slider, Haversine distance sorting. |
| **Product Comparison** | Multi-vendor comparison table, lowest-price and nearest-distance sorting, automatic incompatible-unit detection (e.g., `kg` vs `dozen` for Banana), savings summary. |
| **Customer Enquiries** | Enquiry submission linked to vendor/product, threaded vendor & customer replies, status lifecycle (`PENDING` → `RESPONDED` → `CLOSED`), notifications. |
| **Daily Discount Offers** | Vendor publishing with auto discount %, quantity, start/expiry times, automatic backend expiry on read and every 60s via scheduler. |
| **Kannada Voice Assistant** | Browser Web Speech API (`kn-IN` & `en-IN`), pure decoupled command parser supporting Kannada digits (`೦-೯`), editable confirmation preview, manual text fallback, sample command chips. |
| **Admin Governance** | Vendor approval/rejection with reasons, user activation/deactivation, bilingual category CRUD, marketplace monitor, platform analytics. |
| **Documentation & API Docs** | Swagger/OpenAPI UI at `/api-docs`, academic project report, architecture, database, API, and testing docs. |

## 4. Technology Stack

- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, shadcn/ui-style Radix primitives, Lucide React, Redux Toolkit, React Router DOM v6, Axios, React Hook Form, Zod, Recharts, Socket.IO Client, Leaflet & React Leaflet.
- **Backend:** Node.js, Express.js, TypeScript, Prisma ORM 6, SQLite, JWT, bcryptjs, Zod, Socket.IO, Swagger UI Express, Multer, Helmet, CORS, Morgan, express-rate-limit.
- **Testing:** Jest + Supertest (backend integration tests), Vitest + React Testing Library (frontend unit & component tests).
- **Tooling:** npm, concurrently, tsx, Prettier, Git.

## 5. Architecture Summary

```mermaid
flowchart LR
  subgraph Client["Frontend (React + Vite :5173)"]
    UI["Pages & shadcn/ui Components"]
    Store["Redux Toolkit Store"]
    Voice["Web Speech API + Pure Parser"]
    Map["Leaflet + OpenStreetMap"]
  end

  subgraph Server["Backend (Express + TS :5000)"]
    API["REST API (/api/*)"]
    Auth["JWT + RBAC Middleware"]
    WS["Socket.IO Server"]
    Swagger["Swagger UI (/api-docs)"]
    Uploads["Multer Static Uploads"]
  end

  DB[("SQLite DB\nbackend/prisma/vendorconnect.db")]

  UI --> Store --> API
  UI --> Voice
  UI --> Map
  UI <--> WS
  API --> Auth --> DB
  API --> Uploads
```

See [docs/SYSTEM_ARCHITECTURE.md](docs/SYSTEM_ARCHITECTURE.md) for full details.

## 6. Folder Structure

```text
VendorConnect/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   ├── seed.ts
│   │   └── vendorconnect.db     # Generated locally (gitignored)
│   ├── src/
│   │   ├── config/              # env, prisma, swagger
│   │   ├── constants/
│   │   ├── controllers/
│   │   ├── middleware/          # auth, validate, upload, errorHandler
│   │   ├── routes/
│   │   ├── sockets/
│   │   ├── utils/               # errors, geo (Haversine), jwt, offerExpiry, response
│   │   ├── validators/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/
│   ├── uploads/
│   ├── .env.example
│   ├── package.json
│   └── README.md
├── frontend/
│   ├── src/
│   │   ├── components/          # ui/, ProductCard, VendorCard, VendorMap, EnquiryModal
│   │   ├── hooks/
│   │   ├── layouts/             # PublicLayout, DashboardLayout
│   │   ├── lib/                 # utils, i18n
│   │   ├── pages/               # auth/, customer/, vendor/, admin/, public pages
│   │   ├── services/            # api.ts, socket.ts
│   │   ├── store/               # authSlice, locationSlice, uiSlice
│   │   ├── tests/
│   │   ├── types/
│   │   └── utils/               # voiceParser.ts
│   ├── .env.example
│   ├── package.json
│   └── README.md
├── docs/
│   ├── PROJECT_REPORT.md
│   ├── SYSTEM_ARCHITECTURE.md
│   ├── DATABASE_DESIGN.md
│   ├── API_DOCUMENTATION.md
│   └── TESTING_REPORT.md
├── scripts/
│   └── setup.mjs                # Cross-platform setup automation
├── .gitignore
├── LICENSE
├── package.json
└── README.md
```

## 7. Prerequisites

- **Node.js** `>= 18.0.0` (verified on `v24.19.0`)
- **npm** `>= 9.0.0` (verified on `v11.17.0`)
- **Git** (to clone the repository)

No PostgreSQL, Docker, cloud database, or paid API keys are required.

## 8. Node.js Installation

Download the LTS release from https://nodejs.org/ and confirm installation:

```bash
node -v
npm -v
```

## 9. Repository Cloning

```bash
git clone <your-repository-url> VendorConnect
cd VendorConnect
```

## 10. Quick Installation & Setup

```bash
npm install
npm run setup
npm run dev
```

What `npm run setup` executes cross-platform via `scripts/setup.mjs`:
1. Copies `backend/.env.example` → `backend/.env` and `frontend/.env.example` → `frontend/.env` (only if missing).
2. Ensures `backend/uploads/` exists.
3. Installs backend and frontend npm dependencies.
4. Runs `prisma generate`.
5. Applies Prisma SQLite migrations (`prisma migrate deploy`) to create `backend/prisma/vendorconnect.db`.
6. Runs the idempotent seed script (`prisma/seed.ts`). Existing data is **never** wiped or reset.

## 11. Environment Configuration

- **`backend/.env.example`:**
  ```env
  PORT=5000
  NODE_ENV=development
  DATABASE_URL=file:./vendorconnect.db
  JWT_SECRET=replace_with_a_secure_random_secret_at_least_32_chars
  JWT_EXPIRES_IN=1d
  CLIENT_URL=http://localhost:5173
  UPLOAD_DIR=uploads
  MAX_FILE_SIZE_MB=5
  ```
- **`frontend/.env.example`:**
  ```env
  VITE_API_BASE_URL=http://localhost:5000/api
  ```

Environment variables in the backend are validated at startup with Zod (`backend/src/config/env.ts`).

## 12. Database Initialization

SQLite database location: `backend/prisma/vendorconnect.db` (resolved relative to `backend/prisma/schema.prisma`).

```bash
npm run db:generate
npm run db:migrate
```

## 13. Database Seeding

```bash
npm run db:seed
```

The seed script is idempotent — running it again preserves existing records and avoids duplicating products, offers, or enquiries.

## 14. Frontend Startup (Independent)

```bash
npm run dev:frontend
# http://localhost:5173
```

## 15. Backend Startup (Independent)

```bash
npm run dev:backend
# http://localhost:5000
```

## 16. Combined Startup

```bash
npm run dev
```

| Service | URL |
| --- | --- |
| Frontend Web App | http://localhost:5173 |
| Backend Server | http://localhost:5000 |
| REST API Base | http://localhost:5000/api |
| Swagger / OpenAPI UI | http://localhost:5000/api-docs |
| Health Endpoint | http://localhost:5000/api/health |

## 17. Testing

```bash
# Run both backend (Jest + Supertest) and frontend (Vitest + RTL)
npm test

# Individual suites
npm run test:backend
npm run test:frontend
```

Verified test results:
- Backend: **16/16 passed** (`backend/tests/api.test.ts`).
- Frontend: **9/9 passed** (`frontend/src/tests/app.test.tsx`).

See [docs/TESTING_REPORT.md](docs/TESTING_REPORT.md).

## 18. API Documentation

- Interactive Swagger UI: **http://localhost:5000/api-docs**
- Markdown reference: [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md)

## 19. Demo Credentials (Development Only)

> These accounts are **strictly for local development and testing**. Do not reuse these passwords in any production environment.

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| **Admin** | `admin@vendorconnect.local` | `Admin@12345` | Full governance & vendor approvals |
| **Vendor (Approved)** | `vendor1@vendorconnect.local` | `Vendor@12345` | Kaveri Fresh Greens (Basavanagudi) |
| **Vendor (Approved)** | `vendor2@vendorconnect.local` | `Vendor@12345` | Nandini Corner Mart (Jayanagar) |
| **Vendor (Approved)** | `vendor3@vendorconnect.local` | `Vendor@12345` | Deccan Fruit & Spice House (Malleswaram) |
| **Vendor (Approved)** | `vendor4@vendorconnect.local` | `Vendor@12345` | Karavali Grains & Bakery (Indiranagar) |
| **Vendor (Pending)** | `vendor.pending@vendorconnect.local` | `Vendor@12345` | Malnad Home Spices (awaiting admin approval) |
| **Customer** | `customer1@vendorconnect.local` | `Customer@12345` | Also `customer2`–`customer5@vendorconnect.local` |

## 20. Troubleshooting

- **Prisma binary download blocked / npm 11 `allow-scripts` warning:** Run `npm --prefix backend run prisma:generate` once with internet access so Prisma downloads the SQLite query engine binary.
- **Voice Assistant microphone unavailable:** The Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) works best in Chrome/Edge. On unsupported browsers (or denied mic permissions), use the built-in manual command input or clickable Kannada/English sample chips.
- **Geolocation denied on Nearby Vendors:** Click one of the neighborhood presets (Basavanagudi, Jayanagar, Malleswaram, Indiranagar) or enter latitude/longitude manually.
- **Port 5000 or 5173 already in use:** Update `PORT` in `backend/.env` or stop the conflicting process.

## 21. GitHub Contribution Instructions

1. Fork the repository and create a feature branch (`git checkout -b feat/your-feature`).
2. Make changes keeping frontend (`frontend/`) and backend (`backend/`) cleanly separated.
3. Run `npm run build` and `npm test` before committing.
4. Ensure `.env`, `*.db`, `node_modules/`, and `uploads/*` remain gitignored.
5. Open a pull request describing the change and verification performed.

## 22. Future Improvements

- Real-time toast/badge refresh wired to Socket.IO events on all dashboard pages.
- Offline-first PWA support for low-connectivity vendor markets.
- Unit conversion helper (e.g., `g` ↔ `kg`, `ml` ↔ `liter`) during price comparison.
- Order reservation / click-and-collect workflow and customer reviews/ratings.
- Multi-language support beyond English and Kannada (Hindi, Tamil, Telugu).

---

Licensed under the [MIT License](LICENSE).
