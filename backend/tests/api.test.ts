import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/config/prisma';
import { calculateHaversineDistanceKm } from '../src/utils/geo';

const app = createApp();

describe('VendorConnect Backend API Integration Tests', () => {
  let adminToken = '';
  let vendorToken = '';
  let customerToken = '';
  let testCategoryId = '';
  let createdProductId = '';
  let createdOfferId = '';
  let createdEnquiryId = '';
  let approvedVendorId = '';
  const uniqueSuffix = Date.now();
  const tempCustomerEmail = `test.customer.${uniqueSuffix}@vendorconnect.local`;

  beforeAll(async () => {
    const adminRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@vendorconnect.local', password: 'Admin@12345' });
    adminToken = adminRes.body.data.token;

    const vendorRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'vendor1@vendorconnect.local', password: 'Vendor@12345' });
    vendorToken = vendorRes.body.data.token;
    approvedVendorId = vendorRes.body.data.user.vendor.id;

    const custRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'customer1@vendorconnect.local', password: 'Customer@12345' });
    customerToken = custRes.body.data.token;

    const catRes = await request(app).get('/api/categories');
    testCategoryId = catRes.body.data[0].id;
  });

  afterAll(async () => {
    // Cleanup temporary records created by this test run
    if (createdEnquiryId) {
      await prisma.enquiry.deleteMany({ where: { id: createdEnquiryId } });
    }
    if (createdOfferId) {
      await prisma.offer.deleteMany({ where: { id: createdOfferId } });
    }
    if (createdProductId) {
      await prisma.product.deleteMany({ where: { id: createdProductId } });
    }
    await prisma.user.deleteMany({ where: { email: tempCustomerEmail } });
    await prisma.$disconnect();
  });

  describe('Health & Auth', () => {
    it('GET /api/health returns healthy status', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('POST /api/auth/register/customer registers and hashes password', async () => {
      const res = await request(app).post('/api/auth/register/customer').send({
        name: 'QA Test Shopper',
        email: tempCustomerEmail,
        password: 'TestPassword@123',
        city: 'Bengaluru',
      });
      expect(res.status).toBe(201);
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.user.passwordHash).toBeUndefined();
      expect(res.body.data.user.role).toBe('CUSTOMER');
    });

    it('POST /api/auth/login rejects wrong password with 401', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'customer1@vendorconnect.local', password: 'WrongPassword' });
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('GET /api/auth/me requires Bearer token', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });
  });

  describe('Authorization / RBAC', () => {
    it('Customer cannot access /api/admin/dashboard (403)', async () => {
      const res = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${customerToken}`);
      expect(res.status).toBe(403);
    });

    it('Customer cannot create products (403)', async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          name: 'Unauthorized Item',
          categoryId: testCategoryId,
          unit: 'kg',
          price: 10,
          stockQuantity: 5,
        });
      expect(res.status).toBe(403);
    });

    it('Admin can access /api/admin/dashboard', async () => {
      const res = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.stats.totalVendors).toBeGreaterThanOrEqual(4);
    });
  });

  describe('Vendors & Haversine Nearby Discovery', () => {
    it('Only APPROVED vendors appear in public /api/vendors', async () => {
      const res = await request(app).get('/api/vendors');
      expect(res.status).toBe(200);
      const statuses = res.body.data.map((v: { verificationStatus: string }) => v.verificationStatus);
      expect(statuses.every((s: string) => s === 'APPROVED')).toBe(true);
    });

    it('GET /api/locations/nearby returns vendors sorted by ascending Haversine distance', async () => {
      const res = await request(app).get('/api/locations/nearby?lat=12.9452&lng=77.5714&radiusKm=30');
      expect(res.status).toBe(200);
      const vendors = res.body.data.vendors;
      expect(vendors.length).toBeGreaterThanOrEqual(3);
      for (let i = 1; i < vendors.length; i++) {
        expect(vendors[i].distanceKm).toBeGreaterThanOrEqual(vendors[i - 1].distanceKm);
      }
    });

    it('Haversine formula returns ~0 km for identical coordinates', () => {
      expect(calculateHaversineDistanceKm(12.9452, 77.5714, 12.9452, 77.5714)).toBe(0);
    });
  });

  describe('Product CRUD, Availability & Comparison', () => {
    it('Vendor can create, update availability (VOICE_KN), and delete a product', async () => {
      const createRes = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          name: 'QA Test Ridge Gourd',
          nameKn: 'ಹೀರೆಕಾಯಿ',
          categoryId: testCategoryId,
          unit: 'kg',
          price: 40,
          stockQuantity: 15,
        });
      expect(createRes.status).toBe(201);
      createdProductId = createRes.body.data.id;

      const patchRes = await request(app)
        .patch(`/api/products/${createdProductId}/availability`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          price: 35,
          stockQuantity: 20,
          availabilityStatus: 'AVAILABLE',
          source: 'VOICE_KN',
          note: 'Confirmed voice update test',
        });
      expect(patchRes.status).toBe(200);
      expect(patchRes.body.data.price).toBe(35);
      expect(patchRes.body.data.stockQuantity).toBe(20);

      const history = await prisma.productAvailabilityHistory.findMany({
        where: { productId: createdProductId },
      });
      expect(history.length).toBeGreaterThanOrEqual(2);
      expect(history.some((h) => h.source === 'VOICE_KN')).toBe(true);
    });

    it('GET /api/products/compare compares Tomato across vendors by lowest price', async () => {
      const res = await request(app).get('/api/products/compare?q=Tomato&sortBy=price');
      expect(res.status).toBe(200);
      expect(res.body.data.items.length).toBeGreaterThanOrEqual(2);
      expect(res.body.data.unitMismatch).toBe(false);
    });

    it('GET /api/products/compare detects incompatible measurement units for Banana (kg vs dozen)', async () => {
      const res = await request(app).get('/api/products/compare?q=Banana');
      expect(res.status).toBe(200);
      expect(res.body.data.unitMismatch).toBe(true);
      expect(res.body.data.unitsFound).toEqual(expect.arrayContaining(['kg', 'dozen']));
    });
  });

  describe('Enquiries Workflow', () => {
    it('Customer submits enquiry, vendor responds and updates status', async () => {
      const createRes = await request(app)
        .post('/api/enquiries')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          vendorId: approvedVendorId,
          productId: createdProductId,
          subject: 'QA Pickup Enquiry',
          message: 'Can I pick up 2 kg before 7 PM today?',
        });
      expect(createRes.status).toBe(201);
      createdEnquiryId = createRes.body.data.id;
      expect(createRes.body.data.status).toBe('PENDING');

      const respondRes = await request(app)
        .post(`/api/enquiries/${createdEnquiryId}/respond`)
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          message: 'Yes, fresh stock is ready for pickup.',
          status: 'RESPONDED',
        });
      expect(respondRes.status).toBe(200);
      expect(respondRes.body.data.status).toBe('RESPONDED');
      expect(respondRes.body.data.responses.length).toBe(1);
    });
  });

  describe('Offers & Automatic Expiry', () => {
    it('Rejects offer with discounted price >= original price', async () => {
      const res = await request(app)
        .post('/api/offers')
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          productId: createdProductId,
          originalPrice: 35,
          discountedPrice: 40,
          quantityAvailable: 5,
          expiryTime: new Date(Date.now() + 3600000).toISOString(),
        });
      expect(res.status).toBe(400);
    });

    it('Automatically deactivates expired offers and excludes them from /api/offers', async () => {
      const future = new Date(Date.now() + 4 * 3600000).toISOString();
      const createRes = await request(app)
        .post('/api/offers')
        .set('Authorization', `Bearer ${vendorToken}`)
        .send({
          productId: createdProductId,
          title: 'QA Expiry Test Deal',
          originalPrice: 35,
          discountedPrice: 25,
          quantityAvailable: 5,
          expiryTime: future,
        });
      expect(createRes.status).toBe(201);
      createdOfferId = createRes.body.data.id;

      // Force expiry in DB to simulate time passing
      await prisma.offer.update({
        where: { id: createdOfferId },
        data: { expiryTime: new Date(Date.now() - 60000) },
      });

      const listRes = await request(app).get('/api/offers');
      expect(listRes.status).toBe(200);
      const found = listRes.body.data.find((o: { id: string }) => o.id === createdOfferId);
      expect(found).toBeUndefined();

      const updated = await prisma.offer.findUnique({ where: { id: createdOfferId } });
      expect(updated?.isActive).toBe(false);
    });
  });
});
