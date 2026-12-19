# VendorConnect — Academic & Technical Project Report

## 1. Title Page

**Project Title:** VendorConnect — Community-Driven Local Vendor Digital Marketplace  
**Architecture:** Full-Stack TypeScript Web Application (React + Express + Prisma + SQLite)  
**Differentiating Feature:** Bilingual Kannada (`kn-IN`) & English (`en-IN`) Voice-Assisted Inventory Updates with Mandatory Vendor Confirmation  
**Date:** December 2026  
**License:** MIT (Open Source)

---

## 2. Abstract

Local neighborhood vendors play a vital role in supplying fresh vegetables, fruits, dairy, grains, bakery goods, and spices. However, most small retailers lack affordable digital tools to broadcast real-time availability, compare prices transparently, reduce end-of-day spoilage, and communicate with nearby customers. **VendorConnect** is a complete full-stack marketplace built exclusively with free and open-source technologies. It uses React, TypeScript, Vite, Tailwind CSS, Redux Toolkit, Leaflet/OpenStreetMap, and Recharts on the frontend, paired with Node.js, Express.js, TypeScript, Prisma ORM, SQLite, JWT, bcrypt, Multer, Swagger, and Socket.IO on the backend. A key innovation is the confirmation-first Kannada voice assistant powered by the browser Web Speech API, allowing vendors to draft inventory updates using natural Kannada or English speech before verifying and saving changes to SQLite.

---

## 3. Introduction

Urban and semi-urban shoppers increasingly check prices and availability online before visiting a store. While large quick-commerce platforms operate centralized warehouses, local independent vendors remain largely offline. VendorConnect empowers community commerce by giving verified local shops an easy web console without paid cloud infrastructure, proprietary map APIs, or monthly subscriptions.

---

## 4. Problem Statement

Customers struggle to discover which nearby shop currently carries fresh items, at what price, and whether evening discounts are available. Simultaneously, local vendors lose potential sales and face perishable food waste because updating digital catalogs manually is slow and often English-only.

---

## 5. Existing System

Traditionally, local commerce relies on:
- Physical walk-ins to compare prices across multiple stalls.
- Informal phone calls or unorganized messaging groups for availability checks.
- Large commercial delivery apps charging high commissions and requiring smartphones oriented around English forms.

---

## 6. Limitations of Existing System

1. No centralized, transparent price comparison across neighborhood shops.
2. No structured distance-based vendor discovery without paid services.
3. No automated end-of-day discount visibility or automatic expiry.
4. High language and usability barriers for Kannada-speaking vendors.
5. Lack of admin verification to distinguish active, trustworthy shops.

---

## 7. Proposed System

VendorConnect introduces a role-based digital marketplace featuring:
- **Customer Portal:** Discovery, Leaflet/OpenStreetMap nearby search, unit-safe price comparison, active discount offers, enquiry history, and language selection.
- **Vendor Console:** Shop onboarding and profile management, product CRUD, quick daily availability board, end-of-day offer publisher, Recharts analytics, and Kannada voice inventory assistant.
- **Admin Governance Console:** Vendor approval/rejection with documented reasons, user account activation/deactivation, bilingual category management, marketplace monitor, and platform analytics.

---

## 8. Project Objectives

- Build a functional full-stack marketplace backed by SQLite and Prisma ORM.
- Implement secure JWT authentication, bcrypt hashing, and strict RBAC.
- Support Haversine distance-based vendor discovery on OpenStreetMap.
- Prevent misleading price comparisons across incompatible measurement units.
- Automate offer expiry so expired deals never surface publicly.
- Provide a decoupled, confirmation-gated Kannada/English voice assistant.
- Maintain comprehensive technical documentation and automated tests.

---

## 9. Scope of Project

**In Scope (Implemented):** Full authentication, vendor approval workflow, product CRUD + image uploads, quick availability board + audit log, OpenStreetMap nearby discovery, product comparison with unit safety, customer–vendor enquiry threads, auto-expiring offers, Kannada/English voice parser and confirmation UI, dashboards with Recharts, Swagger docs, Jest & Vitest suites.

**Out of Scope / Planned Future Scope:** Payment gateway processing, delivery fleet routing, native mobile apps, cloud object storage, unit conversion between `g`/`kg` or `ml`/`liter`, and paid speech-to-text fallbacks.

---

## 10. Functional Requirements

- Users can register as Customers or Vendors; passwords are never stored in plaintext.
- Only `APPROVED` vendors appear in public marketplace, map, comparison, and offer endpoints.
- Vendors can create, edit, upload images for, quick-update, and delete their own products.
- Customers can search products, filter by category/city/availability, and sort by price or distance.
- Product comparison detects incompatible units and explains the mismatch instead of ranking them together.
- Customers can send enquiries; vendors can reply and mark enquiries `RESPONDED` or `CLOSED`.
- Vendors can publish time-bounded offers; expired offers auto-deactivate on backend reads and via a 60-second interval.
- Voice commands draft structured updates and require explicit vendor confirmation prior to saving.

---

## 11. Non-Functional Requirements

- **Security:** bcrypt hashing, JWT expiry, RBAC middleware, Helmet headers, rate limiting, Zod validation, Multer MIME/size filtering.
- **Portability:** Zero external DB servers; runs locally with only Node.js and npm.
- **Responsiveness:** Mobile, tablet, and desktop layouts using Tailwind CSS.
- **Maintainability:** Strict TypeScript across separate `frontend/` and `backend/` codebases.
- **Observability:** Centralized error handling, Morgan request logging, availability audit history, and Swagger UI.

---

## 12. Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 18, Vite 7, TypeScript, Tailwind CSS 3, Radix UI (shadcn/ui pattern), Lucide React, Redux Toolkit, React Router DOM 6, Axios, React Hook Form, Zod, Recharts, Socket.IO Client, Leaflet, React Leaflet |
| Backend | Node.js, Express.js 4, TypeScript 5, Prisma ORM 6.19, SQLite, JWT, bcryptjs, Zod, Socket.IO, Swagger UI Express, Multer |
| Testing | Jest 29, Supertest 7, Vitest 3, React Testing Library |
| Tooling | npm, concurrently, tsx, Prettier, Git |

---

## 13. System Architecture

VendorConnect adopts a layered client–server architecture. The React SPA handles presentation, Redux state, OpenStreetMap rendering, and Web Speech API capture. The Express backend enforces authentication, authorization, validation, Haversine computation, automatic offer expiry, local file serving, and Socket.IO broadcasts against a single local SQLite file managed by Prisma.

---

## 14. Architecture Diagram

```mermaid
flowchart LR
  subgraph Client["Frontend (React + Vite :5173)"]
    Pages["Public / Customer / Vendor / Admin Pages"]
    Redux["Redux Toolkit (Auth, Location, UI)"]
    Voice["Web Speech API + voiceParser.ts"]
    Map["Leaflet + OpenStreetMap"]
  end

  subgraph Server["Backend (Express + TS :5000)"]
    Routes["REST Routes (/api/*)"]
    MW["JWT + RBAC + Zod + Rate Limit"]
    Multer["Multer Uploads (/uploads)"]
    Expiry["Auto Offer Expiry Service"]
    IO["Socket.IO Server"]
    Swagger["Swagger UI (/api-docs)"]
  end

  DB[("SQLite\nbackend/prisma/vendorconnect.db")]

  Pages --> Redux --> Routes
  Pages --> Voice
  Pages --> Map
  Pages <--> IO
  Routes --> MW --> DB
  MW --> Multer
  MW --> Expiry
```

---

## 15. Database Design

Ten normalized Prisma models stored in `backend/prisma/vendorconnect.db`:
`User`, `Vendor`, `CustomerProfile`, `Category`, `Product`, `Enquiry`, `EnquiryResponse`, `Offer`, `ProductAvailabilityHistory`, and `Notification`.

Refer to [DATABASE_DESIGN.md](DATABASE_DESIGN.md) for complete column definitions and indexes.

---

## 16. Entity Relationship Diagram

```mermaid
erDiagram
  User ||--o| Vendor : "owns"
  User ||--o| CustomerProfile : "profile"
  User ||--o{ Enquiry : "submits"
  User ||--o{ EnquiryResponse : "replies"
  User ||--o{ Notification : "notified"
  Vendor ||--o{ Product : "sells"
  Vendor ||--o{ Enquiry : "receives"
  Vendor ||--o{ Offer : "offers"
  Category ||--o{ Product : "groups"
  Product ||--o{ Enquiry : "referenced by"
  Product ||--o{ Offer : "discounted"
  Product ||--o{ ProductAvailabilityHistory : "audited"
  Enquiry ||--o{ EnquiryResponse : "thread"
```

---

## 17. Module Description

1. **Authentication Module:** Customer/vendor registration, JWT login, `/me` session hydration, language preference persistence.
2. **Vendor Management Module:** Shop profile CRUD, local logo/banner upload, GPS coordinates, verification lifecycle.
3. **Product Management Module:** Full CRUD, bilingual names, quick daily availability updater, audit trail.
4. **Nearby Discovery Module:** Leaflet + OpenStreetMap map, geolocation fallback, presets, manual coordinates, Haversine ranking.
5. **Product Comparison Module:** Vendor comparison table, best-price highlight, savings metric, unit-mismatch warning.
6. **Enquiry Module:** Enquiry submission, threaded follow-ups, vendor status transitions, notifications.
7. **Discount Offers Module:** Percentage calculation, validity window, auto-expiry deactivation.
8. **Kannada Voice Assistant Module:** Speech recognition (`kn-IN` / `en-IN`), decoupled NLP-like regex/dictionary parser, editable confirmation UI, manual fallback.
9. **Admin Module:** Approvals, account toggle, bilingual category management, platform monitoring.

---

## 18. Frontend Implementation

The frontend uses a deep-green (`#166534`) and warm-orange (`#ea580c`) visual system with clean neutral backgrounds (`#f8faf8`), Google Fonts (`Inter` + `Noto Sans Kannada`), responsive sidebar layouts, accessible modal dialogs, toast notifications, loading/empty/error states, and real API integration via Axios.

---

## 19. Backend Implementation

Built with modular controllers, routes, Zod validators, and middleware in `backend/src/`. Separating `createApp()` (`app.ts`) from `server.ts` allows Supertest to test Express routes cleanly without port conflicts. Database seeding (`prisma/seed.ts`) is idempotent so repeated setup runs never wipe data.

---

## 20. API Design

Ten REST route groups mounted under `/api`: `/auth`, `/customers`, `/vendors`, `/products`, `/categories`, `/enquiries`, `/offers`, `/locations`, `/admin`, and `/notifications`, plus `/api/health` and interactive OpenAPI 3.0 Swagger UI at `/api-docs`. See [API_DOCUMENTATION.md](API_DOCUMENTATION.md).

---

## 21. Kannada Voice Assistant

Implemented in `frontend/src/utils/voiceParser.ts` (pure logic) and `frontend/src/pages/vendor/VoiceAssistantPage.tsx` (UI & Web Speech API integration):
- Supports Kannada script (including Kannada digits `೦-೯`), transliterated aliases, and English commands.
- Extracts `productName`, `quantity`, `unit`, `price`, and `availability` (`AVAILABLE`, `LIMITED_STOCK`, `OUT_OF_STOCK`).
- Displays structured JSON preview alongside editable dropdowns and inputs.
- Strictly prohibits automatic writes: only clicking **Confirm & Save Update** invokes `PATCH /api/products/:id/availability` with `source: 'VOICE_KN'` or `'VOICE_EN'`.
- Gracefully detects unsupported browsers and provides manual text input and clickable sample commands.

---

## 22. Security Implementation

- Passwords hashed with `bcryptjs` (10 salt rounds); `passwordHash` is explicitly stripped or excluded from API responses.
- JWT signed with `env.JWT_SECRET` and verified on every protected request, checking live `user.isActive` status in SQLite.
- Strict RBAC guards (`authorize('ADMIN')`, `authorize('VENDOR')`, `authorize('CUSTOMER')`) plus resource-ownership checks on products, offers, and enquiries.
- `helmet`, `cors`, `express-rate-limit` (500 req / 15 min on `/api` outside tests), Zod input validation, and Multer MIME/extension/size enforcement.

---

## 23. Testing Methodology

Two automated suites were written and executed locally:
- **Backend Integration Tests (Jest + Supertest):** Executed against the real Express app and SQLite database, creating and cleaning up temporary test records.
- **Frontend Unit & Component Tests (Vitest + React Testing Library):** Validating pure Kannada/English voice command parsing, formatting utilities, and rendered UI components.

---

## 24. Test Cases

All 16 backend integration tests and 9 frontend unit/component tests passed. Detailed tables are recorded in [TESTING_REPORT.md](TESTING_REPORT.md).

---

## 25. Results and Discussion

- `npm run setup` initializes environment files, installs dependencies, generates Prisma Client, applies migrations (`20261219163208_init`), and seeds data idempotently.
- Compiled backend (`node dist/server.js`) responded with HTTP `200` on `/api/health` and `/api-docs/`, exposed **4** approved vendors (hiding the 1 pending vendor), returned **3** active offers (excluding 2 expired offers), and flagged `unitMismatch: true` when comparing Banana (`kg` vs `dozen`).
- Frontend production build (`tsc -b && vite build`) succeeded with zero TypeScript errors.

---

## 26. Advantages

- Zero recurring cloud/API cost — runs offline except OpenStreetMap tile loading.
- Regional-language inclusivity via Kannada UI toggle and voice parser.
- Safe voice workflow preventing accidental stock corruption.
- Fair comparison protecting shoppers from mismatched measurement units.
- Clean GitHub-ready dual-package structure with cross-platform setup script.

---

## 27. Limitations

- Web Speech API depends on browser vendor support (best in Chrome/Edge) and requires microphone permission.
- SQLite is ideal for single-node local deployments and prototypes rather than massive multi-region concurrent writes.
- No live payment gateway or delivery tracking is included.
- Initial frontend bundle (~1.19 MB minified) is not yet route-split via `React.lazy`.
- Socket.IO server events are emitted on updates, while real-time UI auto-refetch subscriptions on every list view remain a planned enhancement.

---

## 28. Future Enhancements

- Real-time Socket.IO listeners driving automatic dashboard refreshes and live toast badges.
- Unit conversion matrix (`g` ↔ `kg`, `ml` ↔ `liter`) in product comparison.
- Route-based code splitting and PWA offline caching.
- Order reservation, pickup slots, and customer ratings.
- Support for additional Indian languages (Hindi, Tamil, Telugu).

---

## 29. Conclusion

VendorConnect successfully demonstrates a complete, secure, maintainable, and open-source local vendor digital marketplace. Every core module — authentication, vendor approval, product management, OpenStreetMap nearby discovery, unit-safe price comparison, enquiry threads, auto-expiring offers, Kannada voice assistance, and admin governance — is implemented, integrated with a real SQLite database, documented, and verified through automated tests and live smoke checks.

---

## 30. References

1. React Documentation — https://react.dev/
2. Vite Documentation — https://vite.dev/
3. Prisma ORM SQLite Documentation — https://www.prisma.io/docs/orm/overview/databases/sqlite
4. Express.js Guide — https://expressjs.com/
5. Leaflet & OpenStreetMap — https://leafletjs.com/ | https://www.openstreetmap.org/
6. MDN Web Speech API — https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API
7. Swagger / OpenAPI 3.0 Specification — https://swagger.io/specification/
8. Recharts Documentation — https://recharts.org/
