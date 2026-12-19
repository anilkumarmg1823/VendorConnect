# VendorConnect — System Architecture

## 1. High-Level Architecture

VendorConnect uses a strict **decoupled client–server architecture** with separate `frontend/` and `backend/` projects communicating over REST (JSON + JWT Bearer) and Socket.IO WebSockets, backed by a local SQLite database accessed through Prisma ORM.

```mermaid
flowchart TB
  subgraph Browser["Customer / Vendor / Admin Browser"]
    FE["React 18 + Vite SPA\n(localhost:5173)"]
    Redux["Redux Toolkit Store\n(auth, location, ui)"]
    Speech["Web Speech API\n(kn-IN / en-IN)"]
    Parser["Pure Voice Parser\n(voiceParser.ts)"]
    Leaflet["Leaflet + OpenStreetMap"]
    FE --> Redux
    FE --> Speech --> Parser
    FE --> Leaflet
  end

  subgraph Backend["Node.js + Express + TypeScript (localhost:5000)"]
    MW["Helmet · CORS · Morgan · Rate Limit"]
    AuthMW["JWT authenticate / authorize(roles)"]
    Val["Zod Schema Validator"]
    Ctrl["Domain Controllers"]
    Multer["Multer Local Upload Engine"]
    Expiry["Auto Offer Expiry Service\n(on-read + 60s timer)"]
    Socket["Socket.IO Server"]
    Swag["Swagger UI (/api-docs)"]
    MW --> AuthMW --> Val --> Ctrl
    Ctrl --> Multer
    Ctrl --> Expiry
    Ctrl --> Socket
  end

  SQLite[("SQLite File\nbackend/prisma/vendorconnect.db")]
  FS[("Local Disk\nbackend/uploads/")]

  FE -- "HTTP/JSON (Axios + Bearer JWT)" --> MW
  FE <-. "WebSocket Events" .-> Socket
  Ctrl -- "Prisma ORM 6" --> SQLite
  Multer --> FS
```

## 2. Authentication & RBAC Flow

```mermaid
sequenceDiagram
  actor U as User
  participant FE as React Frontend
  participant API as Express /api/auth
  participant DB as SQLite (Prisma)

  U->>FE: Submit email + password
  FE->>API: POST /api/auth/login
  API->>DB: Find User by email
  DB-->>API: User record (passwordHash, role, isActive)
  API->>API: bcrypt.compare() + check isActive
  API-->>FE: 200 OK { user, token (JWT) }
  FE->>FE: Store token in localStorage & Redux authSlice
  FE->>API: GET /api/vendor/me/dashboard (Authorization: Bearer <JWT>)
  API->>API: verifyToken() + authorize('VENDOR')
  API-->>FE: 200 OK dashboard metrics
```

## 3. Vendor Onboarding & Governance Flow

1. Vendor submits shop details, address, GPS coordinates, and credentials via `POST /api/auth/register/vendor`.
2. Backend creates `User(role=VENDOR)` and `Vendor(verificationStatus=PENDING)` in a Prisma transaction and creates admin notifications.
3. Public discovery endpoints (`/api/vendors`, `/api/products`, `/api/offers`, `/api/locations/nearby`) strictly filter `verificationStatus = 'APPROVED'`.
4. Admin reviews pending vendors in `/admin/vendors` and calls `PATCH /api/admin/vendors/:id/approval` (`APPROVED` or `REJECTED` with mandatory reason).
5. Vendor receives a notification and, once approved, appears immediately on the marketplace map and search.

## 4. Customer Discovery & Price Comparison Flow

1. Customer opens `/nearby` or `/marketplace`. Location defaults to Basavanagudi, Bengaluru, or updates via browser geolocation / manual coordinates / area presets.
2. Backend computes great-circle distances in km using `calculateHaversineDistanceKm(lat1, lng1, lat2, lng2)` and sorts ascending.
3. On `/compare`, backend finds matching products by English or Kannada name across approved vendors:
   - If all matches share the same `unit`, sorts by effective price (active offer price if present) or distance and computes savings.
   - If multiple incompatible units exist (e.g., `kg` and `dozen`), sets `unitMismatch: true` and returns a warning instead of misleadingly ranking prices.

## 5. Kannada Voice Assistant Flow

```mermaid
flowchart LR
  A["Vendor clicks Mic\nor enters text / sample"] --> B["Web Speech API\n(kn-IN / en-IN)"]
  B --> C["Recognized Transcript\n(editable text box)"]
  C --> D["parseVoiceCommand()\n(Pure TS function)"]
  D --> E["Structured Draft JSON\n{ productName, qty, unit, price, availability }"]
  E --> F["Vendor Confirmation UI\n(Match SQLite product & edit fields)"]
  F -->|"Explicit click:\nConfirm & Save Update"| G["PATCH /api/products/:id/availability\nsource: VOICE_KN | VOICE_EN"]
  G --> H["SQLite Product Updated +\nProductAvailabilityHistory Logged"]
```

Speech capture is strictly isolated from business logic and database writes — no voice input can ever mutate SQLite without explicit vendor confirmation.
