export type Role = 'CUSTOMER' | 'VENDOR' | 'ADMIN';
export type Language = 'en' | 'kn';
export type VendorStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type AvailabilityStatus = 'AVAILABLE' | 'LIMITED_STOCK' | 'OUT_OF_STOCK';
export type EnquiryStatus = 'PENDING' | 'RESPONDED' | 'CLOSED';
export type ProductUnit = 'kg' | 'g' | 'liter' | 'ml' | 'piece' | 'dozen' | 'bunch' | 'pack';

export interface CustomerProfile {
  id: string;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pinCode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface Vendor {
  id: string;
  userId?: string;
  ownerName: string;
  shopName: string;
  email: string;
  phone: string;
  description?: string | null;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  latitude: number;
  longitude: number;
  businessCategory: string;
  shopLogo?: string | null;
  shopImage?: string | null;
  verificationStatus: VendorStatus;
  rejectionReason?: string | null;
  openingHours?: string | null;
  createdAt?: string;
  updatedAt?: string;
  distanceKm?: number | null;
  products?: Product[];
  offers?: Offer[];
  user?: {
    id: string;
    email: string;
    isActive: boolean;
    createdAt?: string;
  };
  _count?: {
    products: number;
    offers: number;
    enquiries?: number;
  };
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: Role;
  language: Language;
  isActive: boolean;
  createdAt?: string;
  vendor?: Vendor | null;
  customerProfile?: CustomerProfile | null;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  nameKn?: string | null;
  description?: string | null;
  icon?: string | null;
  isActive: boolean;
  _count?: {
    products: number;
  };
}

export interface Offer {
  id: string;
  vendorId: string;
  productId: string;
  title?: string | null;
  description?: string | null;
  originalPrice: number;
  discountedPrice: number;
  discountPercentage: number;
  quantityAvailable: number;
  startTime: string;
  expiryTime: string;
  isActive: boolean;
  isExpired?: boolean;
  distanceKm?: number | null;
  vendor?: Pick<Vendor, 'id' | 'shopName' | 'city' | 'address' | 'phone' | 'latitude' | 'longitude'>;
  product?: Partial<Product> & { category?: Category };
}

export interface Product {
  id: string;
  vendorId: string;
  categoryId: string;
  name: string;
  nameKn?: string | null;
  description?: string | null;
  image?: string | null;
  unit: ProductUnit;
  price: number;
  stockQuantity: number;
  availabilityStatus: AvailabilityStatus;
  isActive: boolean;
  createdAt?: string;
  updatedAt: string;
  category?: Category;
  vendor?: Partial<Vendor>;
  activeOffer?: Offer | null;
  offers?: Offer[];
  distanceKm?: number | null;
  _count?: {
    offers: number;
    enquiries: number;
  };
}

export interface EnquiryResponseItem {
  id: string;
  enquiryId: string;
  responderId: string;
  message: string;
  createdAt: string;
  responder?: {
    id: string;
    name: string;
    role: Role;
  };
}

export interface Enquiry {
  id: string;
  customerId: string;
  vendorId: string;
  productId?: string | null;
  subject?: string | null;
  message: string;
  status: EnquiryStatus;
  createdAt: string;
  updatedAt: string;
  customer?: { id: string; name: string; email: string; phone?: string | null };
  vendor?: Pick<Vendor, 'id' | 'shopName' | 'city' | 'phone' | 'address'>;
  product?: { id: string; name: string; nameKn?: string | null; price: number; unit: string; image?: string | null } | null;
  responses: EnquiryResponseItem[];
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  link?: string | null;
  createdAt: string;
}

export interface ComparisonItem {
  productId: string;
  name: string;
  nameKn?: string | null;
  unit: ProductUnit;
  price: number;
  effectivePrice: number;
  activeOffer?: Offer | null;
  stockQuantity: number;
  availabilityStatus: AvailabilityStatus;
  category?: Category;
  image?: string | null;
  updatedAt: string;
  vendor: Pick<Vendor, 'id' | 'shopName' | 'city' | 'address' | 'latitude' | 'longitude' | 'phone'>;
  distanceKm?: number | null;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
