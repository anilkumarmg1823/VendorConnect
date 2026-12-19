import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/errors';
import { calculateHaversineDistanceKm, isValidLatitude, isValidLongitude } from '../utils/geo';
import { sendSuccess } from '../utils/response';
import { VENDOR_STATUSES } from '../constants';

export async function findNearbyVendors(req: Request, res: Response, next: NextFunction) {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const radiusKm = req.query.radiusKm !== undefined ? Number(req.query.radiusKm) : 25;
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';

    if (!isValidLatitude(lat) || !isValidLongitude(lng)) {
      throw AppError.badRequest('Valid latitude (-90 to 90) and longitude (-180 to 180) are required');
    }

    const where: Record<string, unknown> = {
      verificationStatus: VENDOR_STATUSES.APPROVED,
      user: { isActive: true },
    };

    if (category) {
      where.businessCategory = { contains: category };
    }

    if (search) {
      where.OR = [
        { shopName: { contains: search } },
        { address: { contains: search } },
        { city: { contains: search } },
        {
          products: {
            some: {
              isActive: true,
              OR: [{ name: { contains: search } }, { nameKn: { contains: search } }],
            },
          },
        },
      ];
    }

    const vendors = await prisma.vendor.findMany({
      where,
      include: {
        products: {
          where: { isActive: true },
          select: { id: true, name: true, nameKn: true, price: true, unit: true, availabilityStatus: true },
          take: 5,
        },
        _count: {
          select: {
            products: { where: { isActive: true } },
            offers: { where: { isActive: true, expiryTime: { gt: new Date() } } },
          },
        },
      },
    });

    const results = vendors
      .map((v) => ({
        ...v,
        distanceKm: calculateHaversineDistanceKm(lat, lng, v.latitude, v.longitude),
      }))
      .filter((v) => (radiusKm > 0 ? v.distanceKm <= radiusKm : true))
      .sort((a, b) => a.distanceKm - b.distanceKm);

    return sendSuccess(
      res,
      {
        origin: { lat, lng, radiusKm },
        vendors: results,
      },
      'Nearby vendors retrieved'
    );
  } catch (err) {
    next(err);
  }
}

export async function listCities(_req: Request, res: Response, next: NextFunction) {
  try {
    const vendors = await prisma.vendor.findMany({
      where: { verificationStatus: VENDOR_STATUSES.APPROVED },
      select: { city: true, state: true, latitude: true, longitude: true },
    });

    const cityMap = new Map<string, { city: string; state: string; vendorCount: number; lat: number; lng: number }>();
    for (const v of vendors) {
      const key = v.city.toLowerCase();
      const existing = cityMap.get(key);
      if (existing) {
        existing.vendorCount += 1;
      } else {
        cityMap.set(key, {
          city: v.city,
          state: v.state,
          vendorCount: 1,
          lat: v.latitude,
          lng: v.longitude,
        });
      }
    }

    return sendSuccess(res, Array.from(cityMap.values()));
  } catch (err) {
    next(err);
  }
}
