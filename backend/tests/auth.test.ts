import request from 'supertest';
import jwt from 'jsonwebtoken';
import { app, getTestTokens, SQLI_PAYLOADS, XSS_PAYLOADS } from './helpers';
import { prisma } from '../src/config/prisma';

describe('Authentication, Authorization & Input Security Tests', () => {
  const createdEmails: string[] = [];

  afterAll(async () => {
    if (createdEmails.length > 0) {
      await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
    }
    await prisma.$disconnect();
  });

  describe('Customer Registration', () => {
    it('registers a valid customer with trimmed/lowercased email and omits passwordHash', async () => {
      const email = `  valid.cust.${Date.now()}@Example.COM  `;
      const normalized = email.trim().toLowerCase();
      createdEmails.push(normalized);

      const res = await request(app).post('/api/auth/register/customer').send({
        name: '  Ananya Rao  ',
        email,
        password: 'StrongPassword@1',
        phone: '+91-9876543210',
        city: 'Mysuru',
        state: 'Karnataka',
        pinCode: '570001',
        language: 'kn',
      });

      expect(res.status).toBe(201);
      expect(res.body.data.user.email).toBe(normalized);
      expect(res.body.data.user.name).toBe('Ananya Rao');
      expect(res.body.data.user.role).toBe('CUSTOMER');
      expect(res.body.data.user.passwordHash).toBeUndefined();
      expect(res.body.data.token).toBeDefined();

      // Verify password is stored hashed in SQLite, never plaintext
      const dbUser = await prisma.user.findUnique({ where: { email: normalized } });
      expect(dbUser?.passwordHash).not.toBe('StrongPassword@1');
      expect(dbUser?.passwordHash.startsWith('$2')).toBe(true);
    });

    it('supports Kannada & mixed-language customer names and addresses', async () => {
      const email = `kn.cust.${Date.now()}@vendorconnect.local`;
      createdEmails.push(email);

      const res = await request(app).post('/api/auth/register/customer').send({
        name: 'ರವಿ ಕುಮಾರ್ (Ravi)',
        email,
        password: 'KannadaUser@123',
        address: 'ಗಾಂಧಿ ಬಜಾರ್, ಬೆಂಗಳೂರು',
        language: 'kn',
      });

      expect(res.status).toBe(201);
      expect(res.body.data.user.name).toBe('ರವಿ ಕುಮಾರ್ (Ravi)');
    });

    it('ignores role escalation attempts (always forces CUSTOMER)', async () => {
      const email = `escalate.${Date.now()}@vendorconnect.local`;
      createdEmails.push(email);

      const res = await request(app).post('/api/auth/register/customer').send({
        name: 'Sneaky User',
        email,
        password: 'Password@123',
        role: 'ADMIN',
      });

      expect(res.status).toBe(201);
      expect(res.body.data.user.role).toBe('CUSTOMER');
    });

    it('rejects duplicate email registration with 409', async () => {
      const res = await request(app).post('/api/auth/register/customer').send({
        name: 'Duplicate Customer',
        email: 'customer1@vendorconnect.local',
        password: 'Password@123',
      });
      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    it('rejects empty body, whitespace-only name, invalid email, short password', async () => {
      const empty = await request(app).post('/api/auth/register/customer').send({});
      expect(empty.status).toBe(400);

      const wsName = await request(app).post('/api/auth/register/customer').send({
        name: '   \t\n  ',
        email: 'valid@example.com',
        password: 'Password@1',
      });
      expect(wsName.status).toBe(400);

      const badEmail = await request(app).post('/api/auth/register/customer').send({
        name: 'Test User',
        email: 'not-an-email',
        password: 'Password@1',
      });
      expect(badEmail.status).toBe(400);

      const shortPass = await request(app).post('/api/auth/register/customer').send({
        name: 'Test User',
        email: 'shortpass@example.com',
        password: '12345',
      });
      expect(shortPass.status).toBe(400);

      const badPhone = await request(app).post('/api/auth/register/customer').send({
        name: 'Test User',
        email: 'badphone@example.com',
        password: 'Password@1',
        phone: 'not-a-phone-abc!!',
      });
      expect(badPhone.status).toBe(400);
    });

    it('rejects boundary-exceeding name length (>100 chars)', async () => {
      const res = await request(app).post('/api/auth/register/customer').send({
        name: 'A'.repeat(101),
        email: 'longname@example.com',
        password: 'Password@1',
      });
      expect(res.status).toBe(400);
    });

    it('handles XSS payloads in name safely as plain strings without crashing', async () => {
      const email = `xss.${Date.now()}@vendorconnect.local`;
      createdEmails.push(email);

      const res = await request(app).post('/api/auth/register/customer').send({
        name: XSS_PAYLOADS[0],
        email,
        password: 'Password@123',
      });
      // Either rejected safely or stored literally as text in JSON API
      expect([201, 400]).toContain(res.status);
    });
  });

  describe('Vendor Registration', () => {
    it('registers vendor as PENDING and rejects invalid coordinates', async () => {
      const email = `new.vendor.${Date.now()}@vendorconnect.local`;
      createdEmails.push(email);

      const badLat = await request(app).post('/api/auth/register/vendor').send({
        ownerName: 'Bad Coords',
        shopName: 'Invalid Shop',
        email: 'badcoord@vendorconnect.local',
        password: 'Password@123',
        phone: '+91-9800009999',
        address: '12 Market Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        pinCode: '560001',
        latitude: 120,
        longitude: 77.5,
        businessCategory: 'Vegetables',
      });
      expect(badLat.status).toBe(400);

      const ok = await request(app).post('/api/auth/register/vendor').send({
        ownerName: 'Sunita Patil',
        shopName: 'ಸುನೀತಾ ತಾಜಾ ಅಂಗಡಿ',
        email,
        password: 'Password@123',
        phone: '+91-9800009888',
        address: '22, Main Bazaar Road',
        city: 'Hubballi',
        state: 'Karnataka',
        pinCode: '580020',
        latitude: 15.3647,
        longitude: 75.124,
        businessCategory: 'Vegetables',
      });
      expect(ok.status).toBe(201);
      expect(ok.body.data.user.vendor.verificationStatus).toBe('PENDING');
      expect(ok.body.data.user.vendor.shopName).toBe('ಸುನೀತಾ ತಾಜಾ ಅಂಗಡಿ');
    });
  });

  describe('Login, Malformed JSON & SQL Injection', () => {
    it('rejects empty, unknown, and wrong-password logins with 400/401', async () => {
      expect((await request(app).post('/api/auth/login').send({})).status).toBe(400);
      expect(
        (await request(app).post('/api/auth/login').send({ email: 'nobody@vendorconnect.local', password: 'Password@1' })).status
      ).toBe(401);
      expect(
        (await request(app).post('/api/auth/login').send({ email: 'customer1@vendorconnect.local', password: 'wrong' })).status
      ).toBe(401);
    });

    it('blocks SQL injection payloads during login', async () => {
      for (const payload of SQLI_PAYLOADS) {
        const res = await request(app).post('/api/auth/login').send({ email: payload, password: payload });
        expect([400, 401]).toContain(res.status);
        expect(res.body.data?.token).toBeUndefined();
      }
    });

    it('returns clean 400 (not 500) on malformed JSON payload', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .send('{"email": "broken');
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('JWT Verification & Role-Based Access', () => {
    it('rejects missing, invalid, and expired JWT tokens', async () => {
      expect((await request(app).get('/api/auth/me')).status).toBe(401);
      expect(
        (await request(app).get('/api/auth/me').set('Authorization', 'Bearer invalid.jwt.token')).status
      ).toBe(401);

      const expired = jwt.sign(
        { userId: 'fake', email: 'a@b.com', role: 'CUSTOMER', name: 'Test' },
        process.env.JWT_SECRET!,
        { expiresIn: '-10s' }
      );
      expect(
        (await request(app).get('/api/auth/me').set('Authorization', `Bearer ${expired}`)).status
      ).toBe(401);
    });

    it('enforces RBAC across customer, vendor, and admin routes', async () => {
      const tokens = await getTestTokens();

      expect((await request(app).get('/api/admin/dashboard').set('Authorization', `Bearer ${tokens.customer1Token}`)).status).toBe(403);
      expect((await request(app).get('/api/admin/dashboard').set('Authorization', `Bearer ${tokens.vendor1Token}`)).status).toBe(403);
      expect((await request(app).get('/api/vendors/me/dashboard').set('Authorization', `Bearer ${tokens.customer1Token}`)).status).toBe(403);
      expect((await request(app).get('/api/enquiries/vendor').set('Authorization', `Bearer ${tokens.customer1Token}`)).status).toBe(403);
      expect((await request(app).get('/api/customers/dashboard').set('Authorization', `Bearer ${tokens.vendor1Token}`)).status).toBe(403);
      expect((await request(app).patch('/api/auth/language').set('Authorization', `Bearer ${tokens.customer1Token}`).send({ language: 'fr' })).status).toBe(400);
      expect((await request(app).patch('/api/auth/language').set('Authorization', `Bearer ${tokens.customer1Token}`).send({ language: 'kn' })).status).toBe(200);
      expect((await request(app).post('/api/auth/logout')).status).toBe(200);
    });
  });
});
