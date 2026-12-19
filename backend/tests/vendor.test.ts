import request from 'supertest';
import { app, getTestTokens, VALID_JPEG_BUFFER, VALID_PNG_BUFFER } from './helpers';
import { prisma } from '../src/config/prisma';

describe('Vendor Management & Upload Security Tests', () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('lists only APPROVED vendors publicly and hides PENDING vendor details', async () => {
    const tokens = await getTestTokens();
    const listRes = await request(app).get('/api/vendors');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.length).toBeGreaterThanOrEqual(4);
    expect(listRes.body.data.every((v: { verificationStatus: string }) => v.verificationStatus === 'APPROVED')).toBe(true);

    // Public cannot view pending vendor
    const publicPending = await request(app).get(`/api/vendors/${tokens.pendingVendorId}`);
    expect(publicPending.status).toBe(404);

    // Pending vendor owner & Admin CAN view it
    const ownerPending = await request(app)
      .get(`/api/vendors/${tokens.pendingVendorId}`)
      .set('Authorization', `Bearer ${tokens.pendingVendorToken}`);
    expect(ownerPending.status).toBe(200);

    const adminPending = await request(app)
      .get(`/api/vendors/${tokens.pendingVendorId}`)
      .set('Authorization', `Bearer ${tokens.adminToken}`);
    expect(adminPending.status).toBe(200);
  });

  it('rejects out-of-range coordinates on public /api/vendors distance query', async () => {
    const res = await request(app).get('/api/vendors?lat=999&lng=77.5');
    expect(res.status).toBe(400);
  });

  it('allows vendor to read & update own shop profile and rejects invalid coordinates', async () => {
    const tokens = await getTestTokens();

    const bad = await request(app)
      .put('/api/vendors/me/profile')
      .set('Authorization', `Bearer ${tokens.vendor1Token}`)
      .send({ latitude: -95 });
    expect(bad.status).toBe(400);

    const orig = await request(app)
      .get('/api/vendors/me/profile')
      .set('Authorization', `Bearer ${tokens.vendor1Token}`);
    expect(orig.status).toBe(200);

    const updated = await request(app)
      .put('/api/vendors/me/profile')
      .set('Authorization', `Bearer ${tokens.vendor1Token}`)
      .send({ openingHours: '06:00 AM - 09:30 PM' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.openingHours).toBe('06:00 AM - 09:30 PM');

    const dash = await request(app)
      .get('/api/vendors/me/dashboard')
      .set('Authorization', `Bearer ${tokens.vendor1Token}`);
    expect(dash.status).toBe(200);
    expect(dash.body.data.stats.totalProducts).toBeGreaterThanOrEqual(1);
    expect(dash.body.data.availabilityBreakdown.length).toBe(3);
  });

  it('validates shop image uploads strictly (PNG/JPEG allowed, spoofed EXE/0-byte/invalid ext/oversize blocked)', async () => {
    const tokens = await getTestTokens();

    // Missing file
    const missing = await request(app)
      .post('/api/vendors/me/image?type=logo')
      .set('Authorization', `Bearer ${tokens.vendor1Token}`);
    expect(missing.status).toBe(400);

    // Invalid extension
    const badExt = await request(app)
      .post('/api/vendors/me/image?type=logo')
      .set('Authorization', `Bearer ${tokens.vendor1Token}`)
      .attach('image', Buffer.from('hello'), { filename: 'shell.php', contentType: 'application/x-php' });
    expect(badExt.status).toBe(400);

    // Spoofed executable disguised as .jpg with image/jpeg MIME header
    const spoofedExe = await request(app)
      .post('/api/vendors/me/image?type=logo')
      .set('Authorization', `Bearer ${tokens.vendor1Token}`)
      .attach('image', Buffer.from('MZ\x90\x00FAKE_EXE_PAYLOAD'), {
        filename: 'malware.jpg',
        contentType: 'image/jpeg',
      });
    expect(spoofedExe.status).toBe(400);

    // Zero-byte image
    const zeroByte = await request(app)
      .post('/api/vendors/me/image?type=logo')
      .set('Authorization', `Bearer ${tokens.vendor1Token}`)
      .attach('image', Buffer.alloc(0), { filename: 'empty.png', contentType: 'image/png' });
    expect(zeroByte.status).toBe(400);

    // Oversized image (>5 MB)
    const oversized = await request(app)
      .post('/api/vendors/me/image?type=logo')
      .set('Authorization', `Bearer ${tokens.vendor1Token}`)
      .attach('image', Buffer.concat([VALID_PNG_BUFFER, Buffer.alloc(6 * 1024 * 1024)]), {
        filename: 'huge.png',
        contentType: 'image/png',
      });
    expect(oversized.status).toBe(400);

    // Valid PNG upload
    const okPng = await request(app)
      .post('/api/vendors/me/image?type=logo')
      .set('Authorization', `Bearer ${tokens.vendor1Token}`)
      .attach('image', VALID_PNG_BUFFER, { filename: '../../evil name.png', contentType: 'image/png' });
    expect(okPng.status).toBe(200);
    expect(okPng.body.data.shopLogo).toMatch(/^\/uploads\/\d+-[a-f0-9]+\.png$/);

    // Valid JPEG upload (replaces & cleans previous)
    const okJpg = await request(app)
      .post('/api/vendors/me/image?type=image')
      .set('Authorization', `Bearer ${tokens.vendor1Token}`)
      .attach('image', VALID_JPEG_BUFFER, { filename: 'shop.jpg', contentType: 'image/jpeg' });
    expect(okJpg.status).toBe(200);
    expect(okJpg.body.data.shopImage).toMatch(/^\/uploads\/\d+-[a-f0-9]+\.jpg$/);
  });
});
