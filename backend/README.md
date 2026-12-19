# VendorConnect — Backend REST API & Socket.IO Server

TypeScript Express.js backend backed by **SQLite** via **Prisma ORM**, providing JWT authentication, RBAC authorization, Haversine nearby discovery, product comparison, customer enquiries, auto-expiring daily discount offers, local image uploads, real-time Socket.IO hooks, and Swagger/OpenAPI documentation.

## Architecture

- `src/config/` — Zod-validated environment (`env.ts`), Prisma singleton (`prisma.ts`), OpenAPI 3.0 spec (`swagger.ts`).
- `src/middleware/` — JWT verification & RBAC (`auth.ts`), Zod request validation (`validate.ts`), Multer image upload (`upload.ts`), centralized error handler (`errorHandler.ts`).
- `src/controllers/` — Route handlers for auth, customers, vendors, products, categories, enquiries, offers, locations, admin, notifications.
- `src/routes/` — Express routers mounted under `/api/*`.
- `src/utils/` — `AppError`, `calculateHaversineDistanceKm`, `signToken`/`verifyToken`, `deactivateExpiredOffers`, response/pagination helpers.
- `src/sockets/` — Socket.IO room management and event emitter.
- `src/app.ts` — Exportable Express app (for Supertest integration testing).
- `src/server.ts` — HTTP server, Socket.IO bootstrap, and 60s offer expiry interval.

## SQLite & Prisma Setup

Database file: `backend/prisma/vendorconnect.db` (`DATABASE_URL=file:./vendorconnect.db` relative to `prisma/schema.prisma`).

```bash
cd backend
cp .env.example .env
npm install
npm run prisma:generate
npm run prisma:deploy   # Apply existing migrations without deleting data
npm run prisma:seed     # Idempotent seed data
```

Other Prisma commands:
```bash
npm run prisma:migrate  # Create/apply new migration during development
npm run prisma:studio   # Browse SQLite data visually
```

## Server Startup

```bash
npm run dev    # Hot-reloading dev server via tsx watch (http://localhost:5000)
npm run build  # Compile TypeScript to dist/
npm start      # Run compiled production server (node dist/server.js)
```

## API Route Groups

- `/api/health`
- `/api/auth`
- `/api/customers`
- `/api/vendors`
- `/api/products`
- `/api/categories`
- `/api/enquiries`
- `/api/offers`
- `/api/locations`
- `/api/admin`
- `/api/notifications`
- `/api-docs` (Swagger UI)
- `/uploads/*` (Static image serving)

## Testing

```bash
npm test   # Runs Jest + Supertest integration tests (tests/api.test.ts)
```

## Troubleshooting

- If `prisma generate` fails with `ENOTFOUND binaries.prisma.sh`, ensure internet access when downloading Prisma's query engine binary for the first time.
- If image uploads fail, verify `backend/uploads/` exists and the file is JPG/PNG/WEBP/GIF under 5 MB.
- Ensure `DATABASE_URL` stays `file:./vendorconnect.db` so it resolves inside `backend/prisma/`.
