import request from 'supertest';
import { app, getTestTokens } from './helpers';
import { prisma } from '../src/config/prisma';

describe('Customer Enquiries Workflow & Authorization Tests', () => {
  const createdIds: string[] = [];

  afterAll(async () => {
    if (createdIds.length > 0) {
      await prisma.enquiry.deleteMany({ where: { id: { in: createdIds } } });
    }
    await prisma.$disconnect();
  });

  it('rejects empty/short/overlong messages, pending vendor, and cross-vendor product mismatch', async () => {
    const tokens = await getTestTokens();

    // Too short
    expect(
      (await request(app).post('/api/enquiries').set('Authorization', `Bearer ${tokens.customer1Token}`).send({
        vendorId: tokens.vendor1Id,
        message: 'hi',
      })).status
    ).toBe(400);

    // Too long (>1000 chars)
    expect(
      (await request(app).post('/api/enquiries').set('Authorization', `Bearer ${tokens.customer1Token}`).send({
        vendorId: tokens.vendor1Id,
        message: 'x'.repeat(1001),
      })).status
    ).toBe(400);

    // Pending vendor blocked
    expect(
      (await request(app).post('/api/enquiries').set('Authorization', `Bearer ${tokens.customer1Token}`).send({
        vendorId: tokens.pendingVendorId,
        message: 'Can I enquire from an unapproved vendor?',
      })).status
    ).toBe(404);

    // Product belonging to vendor2 submitted against vendor1 must fail
    const v2Prod = await prisma.product.findFirst({ where: { vendorId: tokens.vendor2Id } });
    expect(
      (await request(app).post('/api/enquiries').set('Authorization', `Bearer ${tokens.customer1Token}`).send({
        vendorId: tokens.vendor1Id,
        productId: v2Prod!.id,
        message: 'Mismatched vendor and product test message',
      })).status
    ).toBe(400);
  });

  it('enforces customer/vendor privacy (IDOR), threaded replies, and blocks replies on CLOSED enquiries', async () => {
    const tokens = await getTestTokens();

    const createRes = await request(app)
      .post('/api/enquiries')
      .set('Authorization', `Bearer ${tokens.customer1Token}`)
      .send({
        vendorId: tokens.vendor1Id,
        subject: 'QA Enquiry Thread',
        message: 'Is fresh coriander available at 6 PM today?',
      });
    expect(createRes.status).toBe(201);
    const id = createRes.body.data.id;
    createdIds.push(id);

    // Other customer cannot reply (403)
    expect(
      (await request(app).post(`/api/enquiries/${id}/respond`).set('Authorization', `Bearer ${tokens.customer2Token}`).send({
        message: 'Intruding reply',
      })).status
    ).toBe(403);

    // Other vendor cannot reply or change status (403)
    expect(
      (await request(app).post(`/api/enquiries/${id}/respond`).set('Authorization', `Bearer ${tokens.vendor2Token}`).send({
        message: 'Wrong shop reply',
      })).status
    ).toBe(403);
    expect(
      (await request(app).patch(`/api/enquiries/${id}/status`).set('Authorization', `Bearer ${tokens.vendor2Token}`).send({
        status: 'CLOSED',
      })).status
    ).toBe(403);

    // Customer cannot close enquiry (403)
    expect(
      (await request(app).patch(`/api/enquiries/${id}/status`).set('Authorization', `Bearer ${tokens.customer1Token}`).send({
        status: 'CLOSED',
      })).status
    ).toBe(403);

    // Owning vendor responds
    const reply = await request(app)
      .post(`/api/enquiries/${id}/respond`)
      .set('Authorization', `Bearer ${tokens.vendor1Token}`)
      .send({ message: 'Yes, fresh bunches are ready until 8 PM.', status: 'RESPONDED' });
    expect(reply.status).toBe(200);
    expect(reply.body.data.status).toBe('RESPONDED');

    // Close enquiry
    const closed = await request(app)
      .patch(`/api/enquiries/${id}/status`)
      .set('Authorization', `Bearer ${tokens.vendor1Token}`)
      .send({ status: 'CLOSED' });
    expect(closed.status).toBe(200);
    expect(closed.body.data.status).toBe('CLOSED');

    // Replying to a CLOSED enquiry must be rejected (400) — BUG-005 regression
    const afterClose = await request(app)
      .post(`/api/enquiries/${id}/respond`)
      .set('Authorization', `Bearer ${tokens.customer1Token}`)
      .send({ message: 'Trying to reply after close' });
    expect(afterClose.status).toBe(400);

    // Non-existent enquiry returns 404
    expect(
      (await request(app).post('/api/enquiries/non-existent-id/respond').set('Authorization', `Bearer ${tokens.vendor1Token}`).send({
        message: 'Hello',
      })).status
    ).toBe(404);
  });
});
