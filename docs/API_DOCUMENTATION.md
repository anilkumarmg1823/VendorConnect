# VendorConnect — REST API Documentation

**Base URL:** `http://localhost:5000/api`  
**Interactive Swagger UI:** `http://localhost:5000/api-docs`

All responses follow a consistent JSON envelope:
```json
{
  "success": true,
  "message": "Descriptive message",
  "data": {},
  "meta": { "page": 1, "limit": 20, "total": 4, "totalPages": 1 }
}
```

Error envelope:
```json
{
  "success": false,
  "message": "Validation failed",
  "code": "VALIDATION_ERROR",
  "details": [{ "field": "email", "message": "Valid email is required" }]
}
```

---

## 1. Health
- `GET /api/health` — Public — Returns server status and timestamp (`200`).

## 2. Authentication (`/api/auth`)
| Method | Endpoint | Auth | Description | Status |
| --- | --- | --- | --- | --- |
| POST | `/auth/register/customer` | Public | Register customer, returns `{ user, token }` | 201, 400, 409 |
| POST | `/auth/register/vendor` | Public | Register vendor (`PENDING`), returns `{ user, token }` | 201, 400, 409 |
| POST | `/auth/login` | Public | Login with `{ email, password }`, returns `{ user, token }` | 200, 401, 403 |
| POST | `/auth/logout` | Public | Stateless logout acknowledgment | 200 |
| GET | `/auth/me` | Bearer | Returns authenticated user profile with vendor/customer relation | 200, 401 |
| PATCH | `/auth/language` | Bearer | Updates preferred language (`"en"` \| `"kn"`) | 200, 400 |

## 3. Customers (`/api/customers`) — `CUSTOMER` or `ADMIN`
- `GET /customers/dashboard` — Stats, recent enquiries, active offers.
- `GET /customers/profile` — Customer profile & address.
- `PUT /customers/profile` — Update name, phone, language, address, city, state, pinCode, coordinates.

## 4. Vendors (`/api/vendors`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| GET | `/vendors` | Public | Approved vendors (`search`, `city`, `category`, `lat`, `lng`, `maxDistance`, `page`, `limit`) |
| GET | `/vendors/:id` | Optional | Public shop details (non-approved visible only to owner/admin) |
| GET | `/vendors/me/profile` | Vendor | Authenticated vendor profile |
| PUT | `/vendors/me/profile` | Vendor | Update shop details & coordinates |
| POST | `/vendors/me/image?type=logo\|image` | Vendor | Multipart image upload (max 5 MB, JPG/PNG/WEBP/GIF) |
| GET | `/vendors/me/dashboard` | Vendor | Analytics, breakdown charts, recent enquiries & history |

## 5. Products (`/api/products`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| GET | `/products` | Public | Search/filter products (`search`, `categoryId`, `vendorId`, `availability`, `city`, `minPrice`, `maxPrice`, `sortBy`, `lat`, `lng`) |
| GET | `/products/compare` | Public | Compare matching products (`q`, `sortBy=price\|distance`, `lat`, `lng`); returns `unitMismatch` and `unitWarning` when units differ |
| GET | `/products/mine` | Vendor | List vendor's own products |
| GET | `/products/:id` | Public | Product details with offers and availability history |
| POST | `/products` | Vendor | Create product (`201`) |
| PUT | `/products/:id` | Vendor owner | Update product fields |
| PATCH | `/products/:id/availability` | Vendor owner | Quick update price, stockQuantity, availabilityStatus, `source` (`MANUAL`\|`VOICE_KN`\|`VOICE_EN`), `note` |
| POST | `/products/:id/image` | Vendor owner | Multipart product image upload |
| DELETE | `/products/:id` | Vendor owner / Admin | Delete product & clean up uploaded image |

## 6. Categories (`/api/categories`)
- `GET /categories` — Public (pass `includeInactive=true` as Admin).
- `POST /categories` — Admin — Create bilingual category.
- `PUT /categories/:id` — Admin — Update category.
- `DELETE /categories/:id` — Admin — Rejects with `400` if linked products exist.

## 7. Enquiries (`/api/enquiries`) — Authenticated
- `POST /enquiries` — Customer — Create enquiry (`vendorId`, `productId?`, `subject?`, `message`).
- `GET /enquiries/my` — Customer — History with optional `status` filter.
- `GET /enquiries/vendor` — Vendor — Incoming enquiries with optional `status` filter.
- `POST /enquiries/:id/respond` — Owner/Vendor/Admin — Add reply and optionally transition status.
- `PATCH /enquiries/:id/status` — Vendor owner/Admin — Change status (`PENDING`\|`RESPONDED`\|`CLOSED`).

## 8. Offers (`/api/offers`)
- `GET /offers` — Public — Automatically expires overdue offers first, then returns active non-expired offers (`categoryId`, `search`, `city`, `sortBy`, `lat`, `lng`).
- `GET /offers/mine` — Vendor — All vendor offers including expired.
- `POST /offers` — Vendor — Publish offer (validates `discountedPrice < originalPrice` and `expiryTime > now`).
- `PUT /offers/:id` — Vendor owner/Admin — Edit offer.
- `PATCH /offers/:id/deactivate` — Vendor owner/Admin — Deactivate offer.

## 9. Locations (`/api/locations`)
- `GET /locations/nearby?lat=...&lng=...&radiusKm=25&search=&category=` — Approved vendors within radius sorted by Haversine distance.
- `GET /locations/cities` — Distinct cities with vendor counts.

## 10. Admin (`/api/admin`) — `ADMIN` only
- `GET /admin/dashboard` — Platform metrics and chart data.
- `GET /admin/users` — List users (`role`, `search`).
- `PATCH /admin/users/:id/status` — Activate/deactivate account (`{ isActive }`).
- `GET /admin/vendors` — List all vendors including pending/rejected (`status`).
- `PATCH /admin/vendors/:id/approval` — Approve or reject (`{ status, rejectionReason }`; reason required for `REJECTED`).
- `GET /admin/monitor` — Recent products, enquiries, and offers snapshot.

## 11. Notifications (`/api/notifications`) — Authenticated
- `GET /notifications` — Latest 30 notifications and `unreadCount`.
- `PATCH /notifications/:id/read` — Mark single notification read.
- `PATCH /notifications/read-all` — Mark all notifications read.
