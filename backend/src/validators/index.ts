import { z } from 'zod';
import { AVAILABILITY_STATUSES, ENQUIRY_STATUSES, PRODUCT_UNITS, VENDOR_STATUSES } from '../constants';

const phoneRegex = /^[+]?[\d\s()-]{7,20}$/;

export const registerCustomerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(100),
  phone: z.string().trim().regex(phoneRegex, 'Enter a valid phone number').optional().or(z.literal('')),
  language: z.enum(['en', 'kn']).optional().default('en'),
  address: z.string().trim().max(250).optional().or(z.literal('')),
  city: z.string().trim().max(100).optional().or(z.literal('')),
  state: z.string().trim().max(100).optional().or(z.literal('')),
  pinCode: z.string().trim().max(12).optional().or(z.literal('')),
});

export const registerVendorSchema = z.object({
  ownerName: z.string().trim().min(2, 'Owner name must be at least 2 characters').max(100),
  shopName: z.string().trim().min(2, 'Shop name must be at least 2 characters').max(120),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  phone: z.string().trim().regex(phoneRegex, 'Valid phone number is required'),
  description: z.string().trim().max(500).optional().or(z.literal('')),
  address: z.string().trim().min(5, 'Shop address is required').max(250),
  city: z.string().trim().min(2, 'City is required').max(100),
  state: z.string().trim().min(2, 'State is required').max(100),
  pinCode: z.string().trim().min(4, 'PIN code is required').max(12),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  businessCategory: z.string().trim().min(2, 'Business category is required').max(100),
  openingHours: z.string().trim().max(100).optional().or(z.literal('')),
  language: z.enum(['en', 'kn']).optional().default('en'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().regex(phoneRegex, 'Enter a valid phone number').optional().or(z.literal('')),
  language: z.enum(['en', 'kn']).optional(),
  address: z.string().trim().max(250).optional().or(z.literal('')),
  city: z.string().trim().max(100).optional().or(z.literal('')),
  state: z.string().trim().max(100).optional().or(z.literal('')),
  pinCode: z.string().trim().max(12).optional().or(z.literal('')),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
});

export const updateVendorProfileSchema = z.object({
  ownerName: z.string().trim().min(2).max(100).optional(),
  shopName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(7).max(20).optional(),
  description: z.string().trim().max(500).optional().or(z.literal('')),
  address: z.string().trim().min(5).max(250).optional(),
  city: z.string().trim().min(2).max(100).optional(),
  state: z.string().trim().min(2).max(100).optional(),
  pinCode: z.string().trim().min(4).max(12).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  businessCategory: z.string().trim().min(2).max(100).optional(),
  openingHours: z.string().trim().max(100).optional().or(z.literal('')),
});

export const createProductSchema = z.object({
  name: z.string().trim().min(2, 'Product name is required').max(120),
  nameKn: z.string().trim().max(120).optional().or(z.literal('')),
  description: z.string().trim().max(500).optional().or(z.literal('')),
  categoryId: z.string().min(1, 'Category is required'),
  unit: z.enum(PRODUCT_UNITS),
  price: z.coerce.number().positive('Price must be greater than 0').max(1000000, 'Price exceeds maximum allowed value'),
  stockQuantity: z.coerce.number().min(0, 'Stock quantity cannot be negative').max(100000, 'Stock quantity exceeds maximum allowed value'),
  availabilityStatus: z
    .enum([
      AVAILABILITY_STATUSES.AVAILABLE,
      AVAILABILITY_STATUSES.LIMITED_STOCK,
      AVAILABILITY_STATUSES.OUT_OF_STOCK,
    ])
    .optional(),
});

export const updateProductSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  nameKn: z.string().trim().max(120).optional().or(z.literal('')),
  description: z.string().trim().max(500).optional().or(z.literal('')),
  categoryId: z.string().min(1).optional(),
  unit: z.enum(PRODUCT_UNITS).optional(),
  price: z.coerce.number().positive().optional(),
  stockQuantity: z.coerce.number().min(0).optional(),
  availabilityStatus: z
    .enum([
      AVAILABILITY_STATUSES.AVAILABLE,
      AVAILABILITY_STATUSES.LIMITED_STOCK,
      AVAILABILITY_STATUSES.OUT_OF_STOCK,
    ])
    .optional(),
  isActive: z.boolean().optional(),
  source: z.enum(['MANUAL', 'VOICE_KN', 'VOICE_EN']).optional(),
  note: z.string().trim().max(250).optional(),
});

export const quickAvailabilitySchema = z
  .object({
    price: z.coerce.number().positive().max(1000000).optional(),
    stockQuantity: z.coerce.number().min(0).max(100000).optional(),
    availabilityStatus: z
      .enum([
        AVAILABILITY_STATUSES.AVAILABLE,
        AVAILABILITY_STATUSES.LIMITED_STOCK,
        AVAILABILITY_STATUSES.OUT_OF_STOCK,
      ])
      .optional(),
    source: z.enum(['MANUAL', 'VOICE_KN', 'VOICE_EN']).optional().default('MANUAL'),
    note: z.string().trim().max(250).optional(),
  })
  .refine(
    (data) =>
      data.price !== undefined ||
      data.stockQuantity !== undefined ||
      data.availabilityStatus !== undefined,
    { message: 'Provide at least one field to update (price, stockQuantity, or availabilityStatus)' }
  );

export const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  nameKn: z.string().trim().max(80).optional().or(z.literal('')),
  description: z.string().trim().max(250).optional().or(z.literal('')),
  icon: z.string().trim().max(40).optional().or(z.literal('')),
});

export const updateCategorySchema = createCategorySchema.partial().extend({
  isActive: z.boolean().optional(),
});

export const createEnquirySchema = z.object({
  vendorId: z.string().min(1, 'Vendor is required'),
  productId: z.string().optional().nullable(),
  subject: z.string().trim().max(150).optional().or(z.literal('')),
  message: z.string().trim().min(5, 'Enquiry message must be at least 5 characters').max(1000),
});

export const respondEnquirySchema = z.object({
  message: z.string().trim().min(2, 'Response message is required').max(1000),
  status: z
    .enum([ENQUIRY_STATUSES.RESPONDED, ENQUIRY_STATUSES.CLOSED])
    .optional()
    .default(ENQUIRY_STATUSES.RESPONDED),
});

export const updateEnquiryStatusSchema = z.object({
  status: z.enum([ENQUIRY_STATUSES.PENDING, ENQUIRY_STATUSES.RESPONDED, ENQUIRY_STATUSES.CLOSED]),
});

export const createOfferSchema = z.object({
  productId: z.string().min(1, 'Product is required'),
  title: z.string().trim().max(120).optional().or(z.literal('')),
  description: z.string().trim().max(400).optional().or(z.literal('')),
  originalPrice: z.coerce.number().positive('Original price must be positive'),
  discountedPrice: z.coerce.number().positive('Discounted price must be positive'),
  quantityAvailable: z.coerce.number().positive('Offer quantity must be positive'),
  startTime: z.string().optional(),
  expiryTime: z.string().min(1, 'Expiry time is required'),
});

export const updateOfferSchema = createOfferSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export const vendorApprovalSchema = z.object({
  status: z.enum([VENDOR_STATUSES.APPROVED, VENDOR_STATUSES.REJECTED, VENDOR_STATUSES.PENDING]),
  rejectionReason: z.string().trim().max(300).optional().or(z.literal('')),
});

export const toggleUserStatusSchema = z.object({
  isActive: z.boolean(),
});
