# VendorConnect — Bug & Security Audit Report

All bugs listed below were **reproduced with automated tests**, fixed in source code, and verified passing during regression runs on `2026-12-19`.

---

## Summary

| Total Bugs Found | Critical | High | Medium | Low | Fixed & Retested | Remaining Open |
| --- | --- | --- | --- | --- | --- | --- |
| **10** | 0 | 3 | 6 | 1 | **10** | 0 |

---

### BUG-001 — Permissive CORS Policy Allowing Any Origin with Credentials
- **Severity:** Medium (Security)
- **File:** `backend/src/app.ts`
- **Steps to Reproduce:** Inspect `cors({ origin })` callback or call with an unlisted origin in production mode.
- **Expected Behaviour:** Only origins listed in `CLIENT_URL` (`ALLOWED_ORIGINS`) should be accepted outside test mode.
- **Actual Behaviour:** Both branches of the callback returned `callback(null, true)`, allowing arbitrary origins with `credentials: true`.
- **Root Cause:** Fallback branch returned `true` instead of `false`.
- **Fix Applied:** Extracted `isOriginAllowed(origin, nodeEnv)` and returned `callback(null, false)` for unlisted origins.
- **Retest Result:** **PASS** (`backend/tests/admin.test.ts`).

### BUG-002 — Malformed JSON Request Body Returns HTTP 500
- **Severity:** Medium (Error Handling)
- **File:** `backend/src/middleware/errorHandler.ts`
- **Steps to Reproduce:** Send `POST /api/auth/login` with `Content-Type: application/json` and body `{"email": "broken`.
- **Expected Behaviour:** HTTP `400 Bad Request` with `code: "INVALID_JSON"` and no stack trace.
- **Actual Behaviour:** Fell through to the `500` handler and logged the raw `SyntaxError`.
- **Root Cause:** `errorHandler` did not handle `SyntaxError` thrown by `express.json()`.
- **Fix Applied:** Added explicit `SyntaxError` (`status === 400`, `'body' in err`) check returning clean `400 INVALID_JSON`.
- **Retest Result:** **PASS** (`backend/tests/auth.test.ts`).

### BUG-003 — Invalid Offer `startTime` Causes Prisma 500 Error
- **Severity:** High (Validation / Crash)
- **File:** `backend/src/controllers/offer.controller.ts`
- **Steps to Reproduce:** Send `POST /api/offers` with `startTime: "not-a-real-date"` and valid future `expiryTime`.
- **Expected Behaviour:** HTTP `400 Bad Request` with clear message.
- **Actual Behaviour:** `500 Internal Server Error` (`PrismaClientValidationError: Provided Date object is invalid`).
- **Root Cause:** `parsedExpiry <= parsedStart` evaluates to `false` when `parsedStart` is `Invalid Date`, letting it reach Prisma.
- **Fix Applied:** Added `Number.isNaN(parsedStart.getTime())` check in both `createOffer` and `updateOffer`.
- **Retest Result:** **PASS** (`backend/tests/offers.test.ts`).

### BUG-004 — Admin Blocked from Deleting Products & Editing Offers (404)
- **Severity:** High (RBAC / Functional)
- **Files:** `backend/src/controllers/product.controller.ts`, `backend/src/controllers/offer.controller.ts`
- **Steps to Reproduce:** Call `DELETE /api/products/:id` or `PUT /api/offers/:id` using an `ADMIN` JWT (who has no `Vendor` profile).
- **Expected Behaviour:** HTTP `200 OK` (authorized per route RBAC).
- **Actual Behaviour:** HTTP `404 Vendor profile not found`.
- **Root Cause:** Both controllers queried `prisma.vendor.findUnique` and threw `404` before checking `req.user.role === 'ADMIN'`.
- **Fix Applied:** Checked `isAdmin` before querying the vendor profile in both handlers.
- **Retest Result:** **PASS** (`backend/tests/product.test.ts`, `backend/tests/offers.test.ts`).

### BUG-005 — Replying to an Already CLOSED Enquiry Succeeds
- **Severity:** Medium (Business Logic)
- **File:** `backend/src/controllers/enquiry.controller.ts`
- **Steps to Reproduce:** Close an enquiry via `PATCH /api/enquiries/:id/status` (`CLOSED`), then `POST /api/enquiries/:id/respond`.
- **Expected Behaviour:** HTTP `400 Bad Request` (`Cannot respond to a closed enquiry`).
- **Actual Behaviour:** Returned `200 OK` and appended a new reply to the closed thread.
- **Root Cause:** Missing status check in `respondToEnquiry`.
- **Fix Applied:** Added guard rejecting replies when `enquiry.status === ENQUIRY_STATUSES.CLOSED`.
- **Retest Result:** **PASS** (`backend/tests/enquiry.test.ts`).

### BUG-006 — Spoofed Executable / Zero-Byte Image Uploads Accepted
- **Severity:** High (Security)
- **Files:** `backend/src/middleware/upload.ts`, `backend/src/routes/vendor.routes.ts`, `backend/src/routes/product.routes.ts`
- **Steps to Reproduce:** Upload `malware.jpg` containing `MZ\x90\x00FAKE_EXE_PAYLOAD` with spoofed `Content-Type: image/jpeg`, or a 0-byte PNG.
- **Expected Behaviour:** HTTP `400 Bad Request` and file removed from disk.
- **Actual Behaviour:** Returned `200 OK` and saved the spoofed payload under `/uploads/`.
- **Root Cause:** `multer` `fileFilter` checked only client-supplied MIME header and file extension, not actual file content or size > 0.
- **Fix Applied:** Added `verifyUploadedImage` middleware inspecting image magic bytes (JPEG, PNG, GIF, WEBP) and non-zero size, unlinking invalid files immediately.
- **Retest Result:** **PASS** (`backend/tests/vendor.test.ts`).

### BUG-007 — Missing Phone Regex, Upper Bounds & Non-Empty Availability Check
- **Severity:** Medium (Validation)
- **File:** `backend/src/validators/index.ts`
- **Steps to Reproduce:** Register with `phone: "not-a-phone-abc!!"`, create product with `price: 999999999`, or send `PATCH /api/products/:id/availability` with `{}`.
- **Expected Behaviour:** All rejected with HTTP `400`.
- **Actual Behaviour:** All succeeded (`201`, `201`, `200`).
- **Root Cause:** Incomplete Zod constraints.
- **Fix Applied:** Added `phoneRegex`, `max(1000000)` for prices, `max(100000)` for stock quantity, and `.refine()` requiring at least one field on `quickAvailabilitySchema`.
- **Retest Result:** **PASS** (`auth.test.ts`, `product.test.ts`, `customer.test.ts`).

### BUG-008 — Out-of-Range `lat`/`lng` Silently Ignored on `/api/vendors` & `/api/products`
- **Severity:** Medium (Validation)
- **Files:** `backend/src/controllers/vendor.controller.ts`, `backend/src/controllers/product.controller.ts`
- **Steps to Reproduce:** Call `GET /api/vendors?lat=999&lng=77.5` or `GET /api/products?lat=999&lng=77.5`.
- **Expected Behaviour:** HTTP `400 Bad Request`.
- **Actual Behaviour:** Returned `200 OK` with bogus Haversine distance calculations.
- **Root Cause:** Only checked `Number.isFinite(lat)` instead of `isValidLatitude(lat)` / `isValidLongitude(lng)`.
- **Fix Applied:** Added range validation matching `/api/locations/nearby`.
- **Retest Result:** **PASS** (`vendor.test.ts`, `product.test.ts`).

### BUG-009 — Voice Parser Converted Negative Stock/Price Into Positive Numbers
- **Severity:** Medium (Data Integrity)
- **File:** `frontend/src/utils/voiceParser.ts`
- **Steps to Reproduce:** Call `parseVoiceCommand('Tomato stock -5 kg', 'en-IN')` or `parseVoiceCommand('Potato price -30 rupees', 'en-IN')`.
- **Expected Behaviour:** Return `null` for negative values so vendors cannot accidentally save wrong positive amounts.
- **Actual Behaviour:** Regex matched only `\d+`, turning `-5` into `5`.
- **Root Cause:** Numeric capture regex omitted optional leading minus sign `-?`.
- **Fix Applied:** Updated regexes to capture `-?\d+(?:\.\d{1,2})?` and explicitly ignore negative quantities and non-positive prices with a clear confidence note.
- **Retest Result:** **PASS** (`frontend/src/tests/voice-assistant.test.tsx`).

### BUG-010 — VoiceAssistantPage Race Condition When Parsing Before Products Finish Loading
- **Severity:** Low (UI / Usability)
- **File:** `frontend/src/pages/vendor/VoiceAssistantPage.tsx`
- **Steps to Reproduce:** Immediately type a command and click **Parse** before `GET /products/mine` resolves.
- **Expected Behaviour:** Once products finish loading, the matched product auto-selects and **Confirm & Save Update** becomes enabled.
- **Actual Behaviour:** `targetProductId` remained `""` and the confirm button stayed permanently disabled until re-parsing.
- **Root Cause:** Matching ran only synchronously inside `applyTranscript()`, not reactively when `products` arrived.
- **Fix Applied:** Added a `useEffect` syncing `targetProductId`, default price, and default quantity once `products` finish loading.
- **Retest Result:** **PASS** (`frontend/src/tests/voice-assistant.test.tsx`).
