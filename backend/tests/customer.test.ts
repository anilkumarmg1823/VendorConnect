import request from 'supertest';
import { app, getTestTokens } from './helpers';
import { prisma } from '../src/config/prisma';

describe('Customer Portal, Listing Endpoints & Admin Approval Flow Tests', () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('retrieves and updates customer profile and dashboard', async () => {
    const tokens = await getTestTokens();

    const getProf = await request(app)
      .get('/api/customers/profile')
      .set('Authorization', `Bearer ${tokens.customer1Token}`);
    expect(getProf.status).toBe(200);
    expect(getProf.body.data.email).toBe('customer1@vendorconnect.local');

    const badPhone = await request(app)
      .put('/api/customers/profile')
      .set('Authorization', `Bearer ${tokens.customer1Token}`)
      .send({ phone: 'abc!!invalid' });
    expect(badPhone.status).toBe(400);

    const upd = await request(app)
      .put('/api/customers/profile')
      .set('Authorization', `Bearer ${tokens.customer1Token}`)
      .send({
        city: 'Bengaluru',
        address: '4th Block, Jayanagar',
        pinCode: '560011',
        language: 'en',
      });
    expect(upd.status).toBe(200);
    expect(upd.body.data.customerProfile.address).toBe('4th Block, Jayanagar');

    const dash = await request(app)
      .get('/api/customers/dashboard')
      .set('Authorization', `Bearer ${tokens.customer1Token}`);
    expect(dash.status).toBe(200);
    expect(dash.body.data.stats.approvedVendorsCount).toBeGreaterThanOrEqual(4);
  });

  it('lists customer enquiries, vendor enquiries, vendor products, and vendor offers', async () => {
    const tokens = await getTestTokens();

    const myEnq = await request(app)
      .get('/api/enquiries/my')
      .set('Authorization', `Bearer ${tokens.customer1Token}`);
    expect(myEnq.status).toBe(200);

    const vendorEnq = await request(app)
      .get('/api/enquiries/vendor')
      .set('Authorization', `Bearer ${tokens.vendor1Token}`);
    expect(vendorEnq.status).toBe(200);

    const myProds = await request(app)
      .get('/api/products/mine')
      .set('Authorization', `Bearer ${tokens.vendor1Token}`);
    expect(myProds.status).toBe(200);
    expect(myProds.body.data.length).toBeGreaterThanOrEqual(1);

    const myOffers = await request(app)
      .get('/api/offers/mine')
      .set('Authorization', `Bearer ${tokens.vendor1Token}`);
    expect(myOffers.status).toBe(200);
    expect(myOffers.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('lists admin users and vendors, approves and rejects vendor with reason, toggles customer status', async () => {
    const tokens = await getTestTokens();

    const users = await request(app)
      .get('/api/admin/users?role=CUSTOMER')
      .set('Authorization', `Bearer ${tokens.adminToken}`);
    expect(users.status).toBe(200);
    expect(users.body.data.length).toBeGreaterThanOrEqual(5);

    const vendors = await request(app)
      .get('/api/admin/vendors?status=PENDING')
      .set('Authorization', `Bearer ${tokens.adminToken}`);
    expect(vendors.status).toBe(200);
    expect(vendors.body.data.length).toBeGreaterThanOrEqual(1);

    // Reject pending vendor with reason, then restore to PENDING
    const rejected = await request(app)
      .patch(`/api/admin/vendors/${tokens.pendingVendorId}/approval`)
      .set('Authorization', `Bearer ${tokens.adminToken}`)
      .send({ status: 'REJECTED', rejectionReason: 'Incomplete GST/address document' });
    expect(rejected.status).toBe(200);
    expect(rejected.body.data.verificationStatus).toBe('REJECTED');

    const restored = await request(app)
      .patch(`/api/admin/vendors/${tokens.pendingVendorId}/approval`)
      .set('Authorization', `Bearer ${tokens.adminToken}`)
      .send({ status: 'PENDING' });
    expect(restored.status).toBe(200);

    // Deactivate customer2, confirm login blocked (403), then reactivate
    const deactivated = await request(app)
      .patch(`/api/admin/users/${tokens.customer2Id}/status`)
      .set('Authorization', `Bearer ${tokens.adminToken}`)
      .send({ isActive: false });
    expect(deactivated.status).toBe(200);

    const blockedLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'customer2@vendorconnect.local', password: 'Customer@12345' });
    expect(blockedLogin.status).toBe(403);

    const reactivated = await request(app)
      .patch(`/api/admin/users/${tokens.customer2Id}/status`)
      .set('Authorization', `Bearer ${tokens.adminToken}`)
      .send({ isActive: true });
    expect(reactivated.status).toBe(200);
  });
});
