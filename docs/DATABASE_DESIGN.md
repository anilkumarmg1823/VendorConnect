# VendorConnect — Database Design

## 1. Engine & Configuration

- **Database Engine:** SQLite (serverless, file-based, zero external setup).
- **ORM:** Prisma ORM v6 (`provider = "sqlite"`).
- **Schema File:** `backend/prisma/schema.prisma`.
- **Database File:** `backend/prisma/vendorconnect.db` (`DATABASE_URL=file:./vendorconnect.db`).
- **Status Fields:** Validated string columns compatible across SQLite versions and strictly enforced via backend Zod schemas and TypeScript constants (`src/constants/index.ts`).

## 2. Entity Relationship Diagram

```mermaid
erDiagram
  User ||--o| Vendor : "owns (1:1)"
  User ||--o| CustomerProfile : "has (1:1)"
  User ||--o{ Enquiry : "sends"
  User ||--o{ EnquiryResponse : "writes"
  User ||--o{ Notification : "receives"

  Vendor ||--o{ Product : "lists"
  Vendor ||--o{ Enquiry : "receives"
  Vendor ||--o{ Offer : "publishes"

  Category ||--o{ Product : "classifies"

  Product ||--o{ Enquiry : "subject of"
  Product ||--o{ Offer : "discounted by"
  Product ||--o{ ProductAvailabilityHistory : "tracks"

  Enquiry ||--o{ EnquiryResponse : "contains"
```

## 3. Data Models

### 3.1 `User`
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | String | PK (`cuid()`) | Unique identifier |
| `name` | String | NOT NULL | Display name |
| `email` | String | UNIQUE, NOT NULL | Lowercased email |
| `passwordHash` | String | NOT NULL | bcrypt hash (10 rounds) |
| `phone` | String | Nullable | Contact number |
| `role` | String | DEFAULT `"CUSTOMER"` | `CUSTOMER` \| `VENDOR` \| `ADMIN` |
| `language` | String | DEFAULT `"en"` | `en` \| `kn` |
| `isActive` | Boolean | DEFAULT `true` | Admin activation toggle |
| `createdAt`, `updatedAt` | DateTime | Auto | Audit timestamps |

Indexes: `role`, `isActive`.

### 3.2 `Vendor`
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | String | PK | |
| `userId` | String | UNIQUE, FK → `User.id` | Cascade delete |
| `ownerName`, `shopName` | String | NOT NULL | |
| `email` | String | UNIQUE, NOT NULL | |
| `phone`, `address`, `city`, `state`, `pinCode` | String | NOT NULL | |
| `description`, `openingHours`, `shopLogo`, `shopImage`, `rejectionReason` | String | Nullable | Local upload paths stored under `/uploads/...` |
| `latitude`, `longitude` | Float | NOT NULL | Used for Leaflet markers & Haversine distance |
| `businessCategory` | String | NOT NULL | Primary category |
| `verificationStatus` | String | DEFAULT `"PENDING"` | `PENDING` \| `APPROVED` \| `REJECTED` |
| `createdAt`, `updatedAt` | DateTime | Auto | |

Indexes: `verificationStatus`, `city`, `businessCategory`, `(latitude, longitude)`.

### 3.3 `CustomerProfile`
`id` (PK), `userId` (UNIQUE FK → `User.id`), `address`, `city`, `state`, `pinCode`, `latitude`, `longitude`, `createdAt`, `updatedAt`.

### 3.4 `Category`
`id` (PK), `name` (UNIQUE), `slug` (UNIQUE), `nameKn`, `description`, `icon`, `isActive` (default `true`), `createdAt`, `updatedAt`.

### 3.5 `Product`
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | String | PK | |
| `vendorId` | String | FK → `Vendor.id` | Cascade delete |
| `categoryId` | String | FK → `Category.id` | Restrict delete |
| `name` | String | NOT NULL | English product name |
| `nameKn` | String | Nullable | Kannada product name |
| `description`, `image` | String | Nullable | Local image path |
| `unit` | String | NOT NULL | `kg`, `g`, `liter`, `ml`, `piece`, `dozen`, `bunch`, `pack` |
| `price` | Float | NOT NULL | Base price in INR |
| `stockQuantity` | Float | DEFAULT `0` | Current quantity |
| `availabilityStatus` | String | DEFAULT `"AVAILABLE"` | `AVAILABLE` \| `LIMITED_STOCK` \| `OUT_OF_STOCK` |
| `isActive` | Boolean | DEFAULT `true` | |
| `createdAt`, `updatedAt` | DateTime | Auto | |

Indexes: `vendorId`, `categoryId`, `name`, `availabilityStatus`, `price`.

### 3.6 `Enquiry`
`id` (PK), `customerId` (FK → `User.id`), `vendorId` (FK → `Vendor.id`), `productId` (nullable FK → `Product.id`), `subject`, `message`, `status` (`PENDING` \| `RESPONDED` \| `CLOSED`), `createdAt`, `updatedAt`.

### 3.7 `EnquiryResponse`
`id` (PK), `enquiryId` (FK → `Enquiry.id`), `responderId` (FK → `User.id`), `message`, `createdAt`, `updatedAt`.

### 3.8 `Offer`
`id` (PK), `vendorId` (FK → `Vendor.id`), `productId` (FK → `Product.id`), `title`, `description`, `originalPrice`, `discountedPrice`, `discountPercentage`, `quantityAvailable`, `startTime`, `expiryTime`, `isActive`, `createdAt`, `updatedAt`.
Composite Index: `(isActive, expiryTime)`.

### 3.9 `ProductAvailabilityHistory`
Logs every product creation, manual quick update, and confirmed voice update (`source`: `MANUAL`, `VOICE_KN`, `VOICE_EN`) with previous & new price, quantity, status, and optional note.

### 3.10 `Notification`
`id` (PK), `userId` (FK → `User.id`), `title`, `message`, `type`, `isRead`, `link`, `createdAt`, `updatedAt`.
Composite Index: `(userId, isRead)`.

## 4. Seed Data Summary

Implemented idempotently in `backend/prisma/seed.ts`:
- **1** Admin account
- **5** Demo customers
- **5** Vendors (**4** `APPROVED`, **1** `PENDING`)
- **6** Bilingual categories
- **20** Products (with overlapping names for comparison and `kg` vs `dozen` Banana mismatch example)
- **5** Discount offers (**3** active, **2** expired)
- **3** Sample enquiries (one `PENDING`, one `RESPONDED`, one `CLOSED`)
- **3** Notifications
