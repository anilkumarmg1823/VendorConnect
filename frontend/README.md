# VendorConnect — Frontend Application

Responsive React + TypeScript single-page marketplace built with Vite, Tailwind CSS, shadcn/ui-style Radix primitives, Redux Toolkit, Leaflet/OpenStreetMap, Recharts, Socket.IO Client, and the browser Web Speech API (`kn-IN` / `en-IN`).

## Architecture

- `src/layouts/` — `PublicLayout` (navbar, language toggle, notification bell, footer) and `DashboardLayout` (role-specific sidebar console).
- `src/pages/` — Public pages (`LandingPage`, `MarketplacePage`, `NearbyVendorsPage`, `ProductComparisonPage`, `DailyOffersPage`, `VendorDetailsPage`), `auth/`, `customer/`, `vendor/` (including `VoiceAssistantPage`), and `admin/`.
- `src/components/` — Reusable UI primitives (`components/ui/`), `ProductCard`, `VendorCard`, `VendorMap`, `EnquiryModal`, `ProtectedRoute`.
- `src/store/` — Redux Toolkit slices: `authSlice`, `locationSlice`, `uiSlice`.
- `src/services/` — Axios API client (`api.ts`) with JWT interceptor and `socket.ts`.
- `src/utils/voiceParser.ts` — Pure Kannada/English speech transcript parser decoupled from Web Speech API and backend persistence.

## Technologies

React 18 · Vite 7 · TypeScript 5 · Tailwind CSS 3 · Radix UI · Lucide React · Redux Toolkit · React Router DOM 6 · Axios · React Hook Form · Zod · Recharts · Socket.IO Client · Leaflet · React Leaflet · Vitest · React Testing Library.

## Installation & Environment Setup

```bash
cd frontend
cp .env.example .env
npm install
```

Default `frontend/.env`:
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

## Commands

```bash
npm run dev      # Start Vite dev server at http://localhost:5173
npm run build    # Type-check (tsc -b) and build production bundle to dist/
npm run preview  # Preview built app locally
npm test         # Run Vitest + React Testing Library suite
npm run lint     # TypeScript check without emitting files
```

## API Integration

All pages communicate with the real Express backend via `src/services/api.ts` (`VITE_API_BASE_URL`). No mock data is used as the application data source. JWT tokens are stored in `localStorage` under `vc_token` and attached automatically to authenticated requests.
