import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/config/prisma';

export const app = createApp();

export interface TestTokens {
  adminToken: string;
  vendor1Token: string;
  vendor1Id: string;
  vendor1UserId: string;
  vendor2Token: string;
  vendor2Id: string;
  pendingVendorToken: string;
  pendingVendorId: string;
  customer1Token: string;
  customer1Id: string;
  customer2Token: string;
  customer2Id: string;
  categoryId: string;
}

let cachedTokens: TestTokens | null = null;

export async function getTestTokens(): Promise<TestTokens> {
  if (cachedTokens) return cachedTokens;

  const [adminRes, v1Res, v2Res, vpRes, c1Res, c2Res, catRes] = await Promise.all([
    request(app).post('/api/auth/login').send({ email: 'admin@vendorconnect.local', password: 'Admin@12345' }),
    request(app).post('/api/auth/login').send({ email: 'vendor1@vendorconnect.local', password: 'Vendor@12345' }),
    request(app).post('/api/auth/login').send({ email: 'vendor2@vendorconnect.local', password: 'Vendor@12345' }),
    request(app).post('/api/auth/login').send({ email: 'vendor.pending@vendorconnect.local', password: 'Vendor@12345' }),
    request(app).post('/api/auth/login').send({ email: 'customer1@vendorconnect.local', password: 'Customer@12345' }),
    request(app).post('/api/auth/login').send({ email: 'customer2@vendorconnect.local', password: 'Customer@12345' }),
    request(app).get('/api/categories'),
  ]);

  cachedTokens = {
    adminToken: adminRes.body.data.token,
    vendor1Token: v1Res.body.data.token,
    vendor1Id: v1Res.body.data.user.vendor.id,
    vendor1UserId: v1Res.body.data.user.id,
    vendor2Token: v2Res.body.data.token,
    vendor2Id: v2Res.body.data.user.vendor.id,
    pendingVendorToken: vpRes.body.data.token,
    pendingVendorId: vpRes.body.data.user.vendor.id,
    customer1Token: c1Res.body.data.token,
    customer1Id: c1Res.body.data.user.id,
    customer2Token: c2Res.body.data.token,
    customer2Id: c2Res.body.data.user.id,
    categoryId: catRes.body.data[0].id,
  };

  return cachedTokens;
}

export async function disconnectPrisma() {
  await prisma.$disconnect();
}

export const XSS_PAYLOADS = [
  "<script>alert('test')</script>",
  '<img src=x onerror=alert(1)>',
  'javascript:alert(1)',
];

export const SQLI_PAYLOADS = [
  "' OR '1'='1",
  "'; DROP TABLE Product; --",
  '" OR ""="',
];

// Minimal valid 1x1 PNG buffer
export const VALID_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

// Minimal valid JPEG magic bytes header
export const VALID_JPEG_BUFFER = Buffer.concat([
  Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]),
  Buffer.alloc(64, 0x00),
]);
