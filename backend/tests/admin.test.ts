import request from 'supertest';
import { app, getTestTokens } from './helpers';
import { prisma } from '../src/config/prisma';

describe('Admin Governance, Categories, Notifications & SQLite Integrity Tests', () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('returns full admin dashboard metrics and marketplace monitor data', async () => {
    const tokens = await getTestTokens();

    const dash = await request(app).get('/api/admin/dashboard').set('Authorization', `Bearer ${tokens.adminToken}`);
    expect(dash.status).toBe(200);
    expect(dash.body.data.stats.totalCustomers).toBeGreaterThanOrEqual(5);
    expect(dash.body.data.stats.pendingVendors).toBeGreaterThanOrEqual(1);

    const mon = await request(app).get('/api/admin/monitor').set('Authorization', `Bearer ${tokens.adminToken}`);
    expect(mon.status).toBe(200);
    expect(mon.body.data.products.length).toBeGreaterThanOrEqual(15);
  });

  it('requires non-empty rejection reason and blocks admin self-deactivation', async () => {
    const tokens = await getTestTokens();

    const noReason = await request(app)
      .patch(`/api/admin/vendors/${tokens.pendingVendorId}/approval`)
      .set('Authorization', `Bearer ${tokens.adminToken}`)
      .send({ status: 'REJECTED', rejectionReason: '   ' });
    expect(noReason.status).toBe(400);

    const adminUser = await prisma.user.findUnique({ where: { email: 'admin@vendorconnect.local' } });
    const selfDisable = await request(app)
      .patch(`/api/admin/users/${adminUser!.id}/status`)
      .set('Authorization', `Bearer ${tokens.adminToken}`)
      .send({ isActive: false });
    expect(selfDisable.status).toBe(400);
  });

  it('supports bilingual category CRUD and prevents deleting categories referenced by products', async () => {
    const tokens = await getTestTokens();

    const dup = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${tokens.adminToken}`)
      .send({ name: 'Vegetables' });
    expect(dup.status).toBe(409);

    const inUseDelete = await request(app)
      .delete(`/api/categories/${tokens.categoryId}`)
      .set('Authorization', `Bearer ${tokens.adminToken}`);
    expect(inUseDelete.status).toBe(400);

    const created = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${tokens.adminToken}`)
      .send({ name: 'QA Flowers', nameKn: 'ಹೂವುಗಳು', description: 'Temporary test category' });
    expect(created.status).toBe(201);
    const catId = created.body.data.id;

    const updated = await request(app)
      .put(`/api/categories/${catId}`)
      .set('Authorization', `Bearer ${tokens.adminToken}`)
      .send({ description: 'Updated description' });
    expect(updated.status).toBe(200);

    const deleted = await request(app)
      .delete(`/api/categories/${catId}`)
      .set('Authorization', `Bearer ${tokens.adminToken}`);
    expect(deleted.status).toBe(200);
  });

  it('prevents unauthorized notification access and marks own notifications read', async () => {
    const tokens = await getTestTokens();

    const list = await request(app).get('/api/notifications').set('Authorization', `Bearer ${tokens.vendor2Token}`);
    expect(list.status).toBe(200);
    const notif = list.body.data.notifications[0];
    if (notif) {
      // Another user cannot mark vendor2's notification read
      const idor = await request(app)
        .patch(`/api/notifications/${notif.id}/read`)
        .set('Authorization', `Bearer ${tokens.customer1Token}`);
      expect(idor.status).toBe(404);

      const ok = await request(app)
        .patch(`/api/notifications/${notif.id}/read`)
        .set('Authorization', `Bearer ${tokens.vendor2Token}`);
      expect(ok.status).toBe(200);
    }

    const markAll = await request(app)
      .patch('/api/notifications/read-all')
      .set('Authorization', `Bearer ${tokens.vendor2Token}`);
    expect(markAll.status).toBe(200);
  });

  it('verifies SQLite foreign key, unique constraints, and seeded counts directly via Prisma', async () => {
    const [users, vendors, categories, products, offers, enquiries] = await Promise.all([
      prisma.user.count(),
      prisma.vendor.count(),
      prisma.category.count(),
      prisma.product.count(),
      prisma.offer.count(),
      prisma.enquiry.count(),
    ]);
    expect(users).toBeGreaterThanOrEqual(11);
    expect(vendors).toBeGreaterThanOrEqual(5);
    expect(categories).toBeGreaterThanOrEqual(6);
    expect(products).toBeGreaterThanOrEqual(20);
    expect(offers).toBeGreaterThanOrEqual(5);
    expect(enquiries).toBeGreaterThanOrEqual(3);

    // Unique constraint on User.email
    await expect(
      prisma.user.create({
        data: { name: 'Dup', email: 'admin@vendorconnect.local', passwordHash: 'x' },
      })
    ).rejects.toThrow();

    // Foreign key constraint on Product.categoryId
    const v = await prisma.vendor.findFirst();
    await expect(
      prisma.product.create({
        data: {
          vendorId: v!.id,
          categoryId: 'missing-fk-category',
          name: 'Broken FK',
          unit: 'kg',
          price: 10,
          stockQuantity: 1,
        },
      })
    ).rejects.toThrow();
  });

  it('rejects unlisted CORS origins when running outside test mode', async () => {
    const { isOriginAllowed } = await import('../src/app');
    expect(typeof isOriginAllowed).toBe('function');
    expect(isOriginAllowed('http://localhost:5173', 'production')).toBe(true);
    expect(isOriginAllowed('https://evil-attacker.example.com', 'production')).toBe(false);
  });
});
