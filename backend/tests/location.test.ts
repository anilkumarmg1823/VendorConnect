import request from 'supertest';
import { app } from './helpers';
import { calculateHaversineDistanceKm } from '../src/utils/geo';

describe('Location & Haversine Nearby Discovery Tests', () => {
  it('computes accurate Haversine distances', () => {
    expect(calculateHaversineDistanceKm(12.9452, 77.5714, 12.9452, 77.5714)).toBe(0);
    const d = calculateHaversineDistanceKm(12.9452, 77.5714, 12.9719, 77.6412);
    expect(d).toBeGreaterThan(7);
    expect(d).toBeLessThan(9);
  });

  it('rejects missing or out-of-range coordinates with 400', async () => {
    expect((await request(app).get('/api/locations/nearby')).status).toBe(400);
    expect((await request(app).get('/api/locations/nearby?lat=abc&lng=77.5')).status).toBe(400);
    expect((await request(app).get('/api/locations/nearby?lat=91&lng=77.5')).status).toBe(400);
    expect((await request(app).get('/api/locations/nearby?lat=12.9&lng=-181')).status).toBe(400);
  });

  it('returns approved nearby vendors sorted by distance and respects radius filter', async () => {
    const wide = await request(app).get('/api/locations/nearby?lat=12.9452&lng=77.5714&radiusKm=30');
    expect(wide.status).toBe(200);
    const vendors = wide.body.data.vendors;
    expect(vendors.length).toBe(4);
    for (let i = 1; i < vendors.length; i++) {
      expect(vendors[i].distanceKm).toBeGreaterThanOrEqual(vendors[i - 1].distanceKm);
    }

    const tiny = await request(app).get('/api/locations/nearby?lat=12.9452&lng=77.5714&radiusKm=0.5');
    expect(tiny.status).toBe(200);
    expect(tiny.body.data.vendors.length).toBeLessThan(vendors.length);

    const cities = await request(app).get('/api/locations/cities');
    expect(cities.status).toBe(200);
    expect(cities.body.data.some((c: { city: string }) => c.city === 'Bengaluru')).toBe(true);
  });
});
