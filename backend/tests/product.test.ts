import request from 'supertest';
import { app, getTestTokens, SQLI_PAYLOADS, XSS_PAYLOADS } from './helpers';
import { prisma } from '../src/config/prisma';

describe('Product CRUD, Availability, Comparison & Security Tests', () => {
  const createdProductIds: string[] = [];

  afterAll(async () => {
    if (createdProductIds.length > 0) {
      await prisma.product.deleteMany({ where: { id: { in: createdProductIds } } });
    }
    await prisma.$disconnect();
  });

  it('rejects invalid create payloads (empty, negative/zero/huge price, negative stock, bad unit, invalid category)', async () => {
    const tokens = await getTestTokens();

    expect(
      (await request(app).post('/api/products').set('Authorization', `Bearer ${tokens.vendor1Token}`).send({})).status
    ).toBe(400);

    expect(
      (
        await request(app).post('/api/products').set('Authorization', `Bearer ${tokens.vendor1Token}`).send({
          name: 'Zero Price Item',
          categoryId: tokens.categoryId,
          unit: 'kg',
          price: 0,
          stockQuantity: 10,
        })
      ).status
    ).toBe(400);

    expect(
      (
        await request(app).post('/api/products').set('Authorization', `Bearer ${tokens.vendor1Token}`).send({
          name: 'Negative Price',
          categoryId: tokens.categoryId,
          unit: 'kg',
          price: -25,
          stockQuantity: 10,
        })
      ).status
    ).toBe(400);

    expect(
      (
        await request(app).post('/api/products').set('Authorization', `Bearer ${tokens.vendor1Token}`).send({
          name: 'Absurd Price',
          categoryId: tokens.categoryId,
          unit: 'kg',
          price: 999999999,
          stockQuantity: 10,
        })
      ).status
    ).toBe(400);

    expect(
      (
        await request(app).post('/api/products').set('Authorization', `Bearer ${tokens.vendor1Token}`).send({
          name: 'Negative Stock',
          categoryId: tokens.categoryId,
          unit: 'kg',
          price: 30,
          stockQuantity: -5,
        })
      ).status
    ).toBe(400);

    expect(
      (
        await request(app).post('/api/products').set('Authorization', `Bearer ${tokens.vendor1Token}`).send({
          name: 'Bad Unit',
          categoryId: tokens.categoryId,
          unit: 'barrel',
          price: 30,
          stockQuantity: 5,
        })
      ).status
    ).toBe(400);

    expect(
      (
        await request(app).post('/api/products').set('Authorization', `Bearer ${tokens.vendor1Token}`).send({
          name: 'Bad Cat',
          categoryId: 'non-existent-category-id',
          unit: 'kg',
          price: 30,
          stockQuantity: 5,
        })
      ).status
    ).toBe(400);
  });

  it('creates product with Kannada + emoji description, updates availability, logs audit trail, blocks IDOR', async () => {
    const tokens = await getTestTokens();

    const createRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${tokens.vendor1Token}`)
      .send({
        name: 'Fresh Beans',
        nameKn: 'ಹುರುಳಿಕಾಯಿ',
        description: 'Picked today 🌱 ' + XSS_PAYLOADS[0],
        categoryId: tokens.categoryId,
        unit: 'kg',
        price: 52.5,
        stockQuantity: 12,
      });

    expect(createRes.status).toBe(201);
    const productId = createRes.body.data.id;
    createdProductIds.push(productId);
    expect(createRes.body.data.availabilityStatus).toBe('AVAILABLE');

    // Cross-vendor IDOR must fail (403)
    const idorEdit = await request(app)
      .put(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${tokens.vendor2Token}`)
      .send({ price: 1 });
    expect(idorEdit.status).toBe(403);

    const idorPatch = await request(app)
      .patch(`/api/products/${productId}/availability`)
      .set('Authorization', `Bearer ${tokens.vendor2Token}`)
      .send({ availabilityStatus: 'OUT_OF_STOCK' });
    expect(idorPatch.status).toBe(403);

    const idorDelete = await request(app)
      .delete(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${tokens.vendor2Token}`);
    expect(idorDelete.status).toBe(403);

    // Empty availability patch must be rejected (400)
    const emptyPatch = await request(app)
      .patch(`/api/products/${productId}/availability`)
      .set('Authorization', `Bearer ${tokens.vendor1Token}`)
      .send({});
    expect(emptyPatch.status).toBe(400);

    // Quick update to OUT_OF_STOCK automatically zeroes stockQuantity when omitted
    const outRes = await request(app)
      .patch(`/api/products/${productId}/availability`)
      .set('Authorization', `Bearer ${tokens.vendor1Token}`)
      .send({ availabilityStatus: 'OUT_OF_STOCK', source: 'VOICE_KN', note: 'Sold out' });
    expect(outRes.status).toBe(200);
    expect(outRes.body.data.stockQuantity).toBe(0);

    // Verify ProductAvailabilityHistory logged
    const detail = await request(app).get(`/api/products/${productId}`);
    expect(detail.status).toBe(200);
    expect(detail.body.data.availabilityHistory.length).toBeGreaterThanOrEqual(2);
    expect(detail.body.data.availabilityHistory.some((h: { source: string }) => h.source === 'VOICE_KN')).toBe(true);
  });

  it('allows ADMIN to delete a product even though Admin has no Vendor profile (BUG-004 regression)', async () => {
    const tokens = await getTestTokens();
    const createRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${tokens.vendor1Token}`)
      .send({
        name: 'Admin Delete Target',
        categoryId: tokens.categoryId,
        unit: 'pack',
        price: 25,
        stockQuantity: 4,
      });
    expect(createRes.status).toBe(201);
    const id = createRes.body.data.id;

    const delRes = await request(app)
      .delete(`/api/products/${id}`)
      .set('Authorization', `Bearer ${tokens.adminToken}`);
    expect(delRes.status).toBe(200);

    const check = await request(app).get(`/api/products/${id}`);
    expect(check.status).toBe(404);
  });

  it('compares products accurately, detects incompatible units, and neutralizes SQL injection', async () => {
    const tomato = await request(app).get('/api/products/compare?q=Tomato&sortBy=price');
    expect(tomato.status).toBe(200);
    expect(tomato.body.data.unitMismatch).toBe(false);
    expect(tomato.body.data.summary.lowestPrice).toBeLessThanOrEqual(tomato.body.data.summary.highestPrice);

    const banana = await request(app).get('/api/products/compare?q=Banana');
    expect(banana.status).toBe(200);
    expect(banana.body.data.unitMismatch).toBe(true);
    expect(banana.body.data.unitWarning).toMatch(/Incompatible measurement units/i);

    const suggestions = await request(app).get('/api/products/compare');
    expect(suggestions.status).toBe(200);
    expect(suggestions.body.data.suggestions.length).toBeGreaterThan(0);

    const noMatch = await request(app).get('/api/products/compare?q=ZZZNoSuchItem999');
    expect(noMatch.status).toBe(200);
    expect(noMatch.body.data.items).toEqual([]);

    for (const payload of SQLI_PAYLOADS) {
      const sqli = await request(app).get(`/api/products?search=${encodeURIComponent(payload)}`);
      expect(sqli.status).toBe(200);
      expect(Array.isArray(sqli.body.data)).toBe(true);
    }

    // Invalid coords must be rejected (400)
    expect((await request(app).get('/api/products?lat=999&lng=77.5')).status).toBe(400);
  });
});
