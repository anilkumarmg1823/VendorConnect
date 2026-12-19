import request from 'supertest';
import { app, getTestTokens } from './helpers';
import { prisma } from '../src/config/prisma';

describe('Discount Offers, Date Boundaries, Auto-Expiry & Admin RBAC Tests', () => {
  const createdOfferIds: string[] = [];
  let v1ProductId = '';

  beforeAll(async () => {
    const tokens = await getTestTokens();
    const p = await prisma.product.findFirst({ where: { vendorId: tokens.vendor1Id } });
    v1ProductId = p!.id;
  });

  afterAll(async () => {
    if (createdOfferIds.length > 0) {
      await prisma.offer.deleteMany({ where: { id: { in: createdOfferIds } } });
    }
    await prisma.$disconnect();
  });

  it('rejects invalid offer prices, zero/negative values, bad dates, and expiry before start', async () => {
    const tokens = await getTestTokens();
    const future = new Date(Date.now() + 4 * 3600000).toISOString();
    const past = new Date(Date.now() - 3600000).toISOString();

    // Discounted == Original
    expect(
      (await request(app).post('/api/offers').set('Authorization', `Bearer ${tokens.vendor1Token}`).send({
        productId: v1ProductId,
        originalPrice: 30,
        discountedPrice: 30,
        quantityAvailable: 5,
        expiryTime: future,
      })).status
    ).toBe(400);

    // Discounted > Original
    expect(
      (await request(app).post('/api/offers').set('Authorization', `Bearer ${tokens.vendor1Token}`).send({
        productId: v1ProductId,
        originalPrice: 30,
        discountedPrice: 45,
        quantityAvailable: 5,
        expiryTime: future,
      })).status
    ).toBe(400);

    // Negative price
    expect(
      (await request(app).post('/api/offers').set('Authorization', `Bearer ${tokens.vendor1Token}`).send({
        productId: v1ProductId,
        originalPrice: 30,
        discountedPrice: -5,
        quantityAvailable: 5,
        expiryTime: future,
      })).status
    ).toBe(400);

    // Past expiry
    expect(
      (await request(app).post('/api/offers').set('Authorization', `Bearer ${tokens.vendor1Token}`).send({
        productId: v1ProductId,
        originalPrice: 30,
        discountedPrice: 20,
        quantityAvailable: 5,
        expiryTime: past,
      })).status
    ).toBe(400);

    // Invalid startTime string — BUG-003 regression (must return 400, NOT 500)
    expect(
      (await request(app).post('/api/offers').set('Authorization', `Bearer ${tokens.vendor1Token}`).send({
        productId: v1ProductId,
        originalPrice: 30,
        discountedPrice: 20,
        quantityAvailable: 5,
        startTime: 'not-a-real-date',
        expiryTime: future,
      })).status
    ).toBe(400);

    // Cross-vendor product offer blocked
    const v2Prod = await prisma.product.findFirst({ where: { vendorId: tokens.vendor2Id } });
    expect(
      (await request(app).post('/api/offers').set('Authorization', `Bearer ${tokens.vendor1Token}`).send({
        productId: v2Prod!.id,
        originalPrice: 30,
        discountedPrice: 20,
        quantityAvailable: 5,
        expiryTime: future,
      })).status
    ).toBe(404);
  });

  it('computes discount %, blocks IDOR edit, lets ADMIN edit (BUG-004 regression), and auto-expires', async () => {
    const tokens = await getTestTokens();
    const future = new Date(Date.now() + 5 * 3600000).toISOString();

    const createRes = await request(app)
      .post('/api/offers')
      .set('Authorization', `Bearer ${tokens.vendor1Token}`)
      .send({
        productId: v1ProductId,
        title: 'QA Evening Deal',
        originalPrice: 100,
        discountedPrice: 75,
        quantityAvailable: 10,
        expiryTime: future,
      });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.discountPercentage).toBe(25);
    const id = createRes.body.data.id;
    createdOfferIds.push(id);

    // Other vendor cannot edit or deactivate
    expect(
      (await request(app).put(`/api/offers/${id}`).set('Authorization', `Bearer ${tokens.vendor2Token}`).send({ title: 'Hacked' })).status
    ).toBe(403);
    expect(
      (await request(app).patch(`/api/offers/${id}/deactivate`).set('Authorization', `Bearer ${tokens.vendor2Token}`)).status
    ).toBe(403);

    // ADMIN can edit offer even without a Vendor profile — BUG-004 regression
    const adminEdit = await request(app)
      .put(`/api/offers/${id}`)
      .set('Authorization', `Bearer ${tokens.adminToken}`)
      .send({ discountedPrice: 70 });
    expect(adminEdit.status).toBe(200);
    expect(adminEdit.body.data.discountPercentage).toBe(30);

    // Simulate expiry passing
    await prisma.offer.update({ where: { id }, data: { expiryTime: new Date(Date.now() - 1000) } });
    const active = await request(app).get('/api/offers');
    expect(active.status).toBe(200);
    expect(active.body.data.some((o: { id: string }) => o.id === id)).toBe(false);

    const dbOffer = await prisma.offer.findUnique({ where: { id } });
    expect(dbOffer?.isActive).toBe(false);
  });
});
