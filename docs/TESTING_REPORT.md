# VendorConnect — Comprehensive QA, Unit, Integration & Security Testing Report

**Execution Date:** 2026-12-19  
**Test Database:** Isolated SQLite database (`backend/prisma/test.db`) provisioned cleanly per run via `backend/tests/globalSetup.ts`. Developer database (`backend/prisma/vendorconnect.db`) remained untouched.

---

## 1. Testing Overview

A full QA audit was performed on VendorConnect covering unit tests, backend API integration tests, isolated SQLite database integrity checks, form & text-field validation, boundary/negative inputs, XSS/SQLi/upload security, RBAC/IDOR authorization, Kannada/English voice parsing & confirmation workflows, and regression verification after fixing 10 discovered defects.

## 2. Testing Environment

- **OS:** Windows (`pwsh`)
- **Node.js:** `v24.19.0`
- **npm:** `11.17.0`
- **Database:** SQLite via Prisma ORM `6.19.3` (isolated `test.db`)

## 3. Testing Tools

- **Backend:** Jest 29, ts-jest, Supertest 7, Jest Coverage (Istanbul)
- **Frontend:** Vitest 3, React Testing Library 16, `@testing-library/jest-dom`, `@testing-library/user-event`
- **Builds:** `tsc -p tsconfig.json` (backend), `tsc -b && vite build` (frontend)

## 4. Automated Test Execution Summary

| Layer | Runner | Suites Passed | Tests Created | Tests Executed | Passed | Failed | Blocked |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Backend API, DB & Security | Jest + Supertest | 8 / 8 | 37 | 37 | **37** | 0 | 0 |
| Frontend Unit, Forms & Voice | Vitest + RTL | 4 / 4 | 22 | 22 | **22** | 0 | 0 |
| **Total Automated** | — | **12 / 12** | **59** | **59** | **59** | **0** | **0** |

> Note: Prior to bug fixes, the expanded run caught **11 failing backend assertions** and **2 failing frontend assertions**, reproducing **10 real defects** documented in [BUG_REPORT.md](BUG_REPORT.md). After fixing all 10 bugs, all **59/59** automated tests pass.

## 5. Backend Code Coverage Report (`jest --runInBand --coverage`)

| File / Module | % Stmts | % Branch | % Funcs | % Lines |
| --- | --- | --- | --- | --- |
| **All files (overall)** | **86.87%** | **56.41%** | **89.43%** | **89.91%** |
| `src/app.ts` | 90.00% | 57.14% | 75.00% | 91.22% |
| `src/config/env.ts` | 77.77% | 0.00% | 100.00% | 77.77% |
| `src/config/prisma.ts` | 100.00% | 80.00% | 100.00% | 100.00% |
| `src/constants/index.ts` | 100.00% | 50.00% | 100.00% | 100.00% |
| `src/controllers/admin.controller.ts` | 90.14% | 72.41% | 100.00% | 92.53% |
| `src/controllers/auth.controller.ts` | 87.14% | 82.75% | 87.50% | 87.14% |
| `src/controllers/category.controller.ts` | 90.24% | 46.66% | 100.00% | 94.87% |
| `src/controllers/customer.controller.ts` | 88.57% | 50.00% | 100.00% | 91.17% |
| `src/controllers/enquiry.controller.ts` | 93.02% | 63.63% | 100.00% | 97.53% |
| `src/controllers/location.controller.ts` | 92.10% | 66.66% | 100.00% | 92.10% |
| `src/controllers/notification.controller.ts` | 91.66% | 100.00% | 100.00% | 91.30% |
| `src/controllers/offer.controller.ts` | 82.72% | 54.76% | 77.77% | 88.11% |
| `src/controllers/product.controller.ts` | 75.11% | 47.08% | 80.00% | 82.29% |
| `src/controllers/vendor.controller.ts` | 82.47% | 45.61% | 77.77% | 84.04% |
| `src/middleware/auth.ts` | 92.50% | 73.33% | 100.00% | 92.50% |
| `src/middleware/errorHandler.ts` | 61.53% | 50.00% | 66.66% | 61.53% |
| `src/middleware/upload.ts` | 82.25% | 63.63% | 85.71% | 85.45% |
| `src/middleware/validate.ts` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/routes/*.ts` (all 10 routers) | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/utils/geo.ts` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/utils/jwt.ts` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/utils/offerExpiry.ts` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/utils/response.ts` | 100.00% | 88.88% | 100.00% | 100.00% |
| `src/validators/index.ts` | 100.00% | 100.00% | 100.00% | 100.00% |

> Frontend statement coverage was not generated because `@vitest/coverage-v8` is not installed in `frontend/package.json`.

## 6. Executed Test Case Matrix

| Test ID | Module | Scenario | Expected Result | Actual Result | Status |
| --- | --- | --- | --- | --- | --- |
| AUTH-01 | Auth | Valid customer registration with trimmed/lowercased email | `201`, bcrypt hash stored, `passwordHash` omitted | `201`, `$2...` hash verified | PASS |
| AUTH-02 | Auth | Kannada + mixed-language customer name & address | `201`, UTF-8 preserved | Preserved identically | PASS |
| AUTH-03 | Auth | Role escalation payload (`role: "ADMIN"`) | Ignored, forced to `CUSTOMER` | `role === "CUSTOMER"` | PASS |
| AUTH-04 | Auth | Duplicate email registration | `409 Conflict` | `409` | PASS |
| AUTH-05 | Auth | Empty, whitespace name, invalid email, short password, bad phone | `400 Bad Request` | All `400` (after BUG-007 fix) | PASS |
| AUTH-06 | Auth | Boundary name length (>100 chars) | `400 Bad Request` | `400` | PASS |
| AUTH-07 | Auth | XSS payload in name | Safely handled (no script execution) | Handled as plain string / rejected | PASS |
| AUTH-08 | Auth | Vendor registration (`PENDING`) + invalid coordinates | `400` on lat=120, `201` `PENDING` on valid Kannada shop | Verified | PASS |
| AUTH-09 | Auth | Empty, unknown, wrong-password logins | `400` / `401` | Verified | PASS |
| AUTH-10 | Auth | SQL injection payloads in login | Blocked (`400`/`401`), no token | No token issued | PASS |
| AUTH-11 | Auth | Malformed JSON body (`{"email":"broken`) | Clean `400 INVALID_JSON` | `400` (after BUG-002 fix) | PASS |
| AUTH-12 | Auth | Missing, invalid, and expired JWT | `401 Unauthorized` | All `401` | PASS |
| AUTH-13 | RBAC | Customer/Vendor cross-role protected routes | `403 Forbidden` | All `403` | PASS |
| VEND-01 | Vendor | Public list hides `PENDING` vendor; owner/admin can view | Public `404`, owner/admin `200` | Verified | PASS |
| VEND-02 | Vendor | Out-of-range coordinates (`lat=999`) on `/api/vendors` | `400 Bad Request` | `400` (after BUG-008 fix) | PASS |
| VEND-03 | Vendor | Shop profile update & dashboard analytics | `200`, accurate stats | Verified | PASS |
| VEND-04 | Upload | Missing file, `.php`, spoofed EXE `.jpg`, 0-byte, >5 MB | All `400 Bad Request` | All `400` (after BUG-006 fix) | PASS |
| VEND-05 | Upload | Valid PNG/JPEG with path-traversal filename | Safe random filename under `/uploads/` | Matched regex | PASS |
| PROD-01 | Product | Empty, zero/negative/huge price, negative stock, bad unit/category | All `400 Bad Request` | All `400` (after BUG-007 fix) | PASS |
| PROD-02 | Product | Create with Kannada + emoji + XSS text, IDOR edit/patch/delete | `201`, cross-vendor `403` | Verified | PASS |
| PROD-03 | Product | Empty availability patch `{}` | `400 Bad Request` | `400` (after BUG-007 fix) | PASS |
| PROD-04 | Product | Quick update `OUT_OF_STOCK` zeroes stock & logs `VOICE_KN` history | `stockQuantity === 0`, history saved | Verified | PASS |
| PROD-05 | Product | Admin deletes product without Vendor profile | `200 OK` | `200` (after BUG-004 fix) | PASS |
| PROD-06 | Compare | Tomato same-unit ranking & Banana `kg` vs `dozen` mismatch | `unitMismatch: false` / `true` | Verified | PASS |
| PROD-07 | Product | SQLi in search query + invalid lat=999 | Parameterized `200`, invalid coords `400` | Verified | PASS |
| ENQ-01 | Enquiry | Short/overlong message, pending vendor, wrong vendor product | `400` / `404` | Verified | PASS |
| ENQ-02 | Enquiry | IDOR reply/status, reply to `CLOSED` enquiry | `403` IDOR, `400` after close | Verified (after BUG-005 fix) | PASS |
| OFF-01 | Offers | `discounted >= original`, negative price, past expiry, bad `startTime` | All `400 Bad Request` | All `400` (after BUG-003 fix) | PASS |
| OFF-02 | Offers | Discount %, IDOR block, Admin edit, automatic expiry on read | `25%`, `403`, Admin `200` (`30%`), excluded when expired | Verified (after BUG-004 fix) | PASS |
| LOC-01 | Location | Haversine accuracy, bad coords, ascending distance sort, radius filter | Accurate sorting & filtering | Verified | PASS |
| ADM-01 | Admin | Dashboard, monitor, reject reason required, self-deactivation blocked | Verified | Verified | PASS |
| ADM-02 | Admin | Bilingual category CRUD & delete-in-use protection | `409` dup, `400` in-use, CRUD ok | Verified | PASS |
| ADM-03 | Admin | Reject/restore vendor, deactivate/reactivate user (blocks login `403`) | Verified | Verified | PASS |
| ADM-04 | Security | Notification IDOR + CORS unlisted origin rejection | `404` IDOR, `isOriginAllowed === false` | Verified (after BUG-001 fix) | PASS |
| DB-01 | SQLite | Unique email constraint, FK violation, seeded counts via Prisma | Throws on violation; counts match | Verified | PASS |
| CUST-01 | Customer | Profile GET/PUT, bad phone rejected, dashboard stats, listings | `200` / `400` bad phone | Verified | PASS |
| FE-VA-01 | Voice | Kannada stock/unavailable/price/digits, mixed, empty, XSS | Accurate extraction | Passed | PASS |
| FE-VA-02 | Voice | Negative stock/price (`-5 kg`, `-30 rupees`) | Returns `null` (not positive) | Passed (after BUG-009 fix) | PASS |
| FE-VA-03 | Voice UI | Unsupported browser fallback + mandatory confirmation before save | `api.patch` only after click | Passed (after BUG-010 fix) | PASS |
| FE-AUTH-01 | Frontend | Login demo fillers, password toggle, Register empty validation & duplicate error | Errors shown, no invalid submit | Passed | PASS |
| FE-PROD-01 | Frontend | `ProductCard` XSS escaping, discount badge, Kannada labels, `EnquiryModal` anon prompt | No `<img>` injection | Passed | PASS |

## 7. Categories Not Executed in Headless Terminal

| Category | Status | Reason |
| --- | --- | --- |
| Live Browser Responsive Layout Visual Audit (320px–1920px) | NOT TESTED | No Playwright/browser E2E runner invoked in this terminal session |
| Live Chrome Microphone Capture (`kn-IN` Web Speech API) | NOT TESTED | Requires real microphone hardware and Chrome UI permission prompt |
| OpenStreetMap Tile Network Rendering | NOT TESTED | Standard terminal sandbox blocks outbound tile downloads |
| Frontend Istanbul/V8 Code Coverage % | NOT TESTED | `@vitest/coverage-v8` package not installed |

## 8. Final Quality Assessment

All **59 automated unit, integration, validation, database, and security tests pass (100% of executed tests)** with **86.87% statement / 89.91% line coverage** on the backend, and both production TypeScript builds (`backend` and `frontend`) succeed with zero errors. Ten genuine defects (including CORS misconfiguration, spoofed image upload acceptance, invalid offer date `500`, malformed JSON `500`, Admin RBAC gaps, closed-enquiry replies, negative voice values, and a product-load race condition) were reproduced, fixed, and verified via regression tests.
