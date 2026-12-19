export const ROLES = {
  CUSTOMER: 'CUSTOMER',
  VENDOR: 'VENDOR',
  ADMIN: 'ADMIN',
} as const;
export type Role = (typeof ROLES)[keyof typeof ROLES];

export const VENDOR_STATUSES = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
} as const;
export type VendorStatus = (typeof VENDOR_STATUSES)[keyof typeof VENDOR_STATUSES];

export const AVAILABILITY_STATUSES = {
  AVAILABLE: 'AVAILABLE',
  LIMITED_STOCK: 'LIMITED_STOCK',
  OUT_OF_STOCK: 'OUT_OF_STOCK',
} as const;
export type AvailabilityStatus = (typeof AVAILABILITY_STATUSES)[keyof typeof AVAILABILITY_STATUSES];

export const ENQUIRY_STATUSES = {
  PENDING: 'PENDING',
  RESPONDED: 'RESPONDED',
  CLOSED: 'CLOSED',
} as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[keyof typeof ENQUIRY_STATUSES];

export const NOTIFICATION_TYPES = {
  ENQUIRY: 'ENQUIRY',
  OFFER: 'OFFER',
  VENDOR_APPROVAL: 'VENDOR_APPROVAL',
  STOCK: 'STOCK',
  SYSTEM: 'SYSTEM',
} as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[keyof typeof NOTIFICATION_TYPES];

export const PRODUCT_UNITS = [
  'kg',
  'g',
  'liter',
  'ml',
  'piece',
  'dozen',
  'bunch',
  'pack',
] as const;

export const ALLOWED_ORIGINS = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim());
