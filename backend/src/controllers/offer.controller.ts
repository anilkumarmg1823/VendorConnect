import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/errors';
import { buildPaginationMeta, parsePagination, sendSuccess } from '../utils/response';
import { calculateHaversineDistanceKm } from '../utils/geo';
import { deactivateExpiredOffers } from '../utils/offerExpiry';
import { emitEvent } from '../sockets';
import { VENDOR_STATUSES } from '../constants';

export async function listActiveOffers(req: Request, res: Response, next: NextFunction) {
  try {
    // Always enforce automatic expiry before returning active offers
    await deactivateExpiredOffers();

    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId.trim() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';
    const lat = req.query.lat !== undefined ? Number(req.query.lat) : undefined;
    const lng = req.query.lng !== undefined ? Number(req.query.lng) : undefined;
    const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);

    const now = new Date();
    const where: Record<string, unknown> = {
      isActive: true,
      expiryTime: { gt: now },
      vendor: {
        verificationStatus: VENDOR_STATUSES.APPROVED,
        user: { isActive: true },
        ...(city ? { city: { contains: city } } : {}),
      },
      product: {
        isActive: true,
        ...(categoryId ? { categoryId } : {}),
      },
    };

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { product: { name: { contains: search } } },
        { product: { nameKn: { contains: search } } },
        { vendor: { shopName: { contains: search } } },
      ];
    }

    const offers = await prisma.offer.findMany({
      where,
      include: {
        vendor: {
          select: {
            id: true,
            shopName: true,
            city: true,
            address: true,
            phone: true,
            latitude: true,
            longitude: true,
          },
        },
        product: {
          include: { category: true },
        },
      },
      orderBy: [{ discountPercentage: 'desc' }, { expiryTime: 'asc' }],
    });

    const enriched = offers.map((o) => ({
      ...o,
      isExpired: new Date(o.expiryTime) <= now,
      distanceKm: hasCoords
        ? calculateHaversineDistanceKm(lat!, lng!, o.vendor.latitude, o.vendor.longitude)
        : null,
    }));

    if (req.query.sortBy === 'distance' && hasCoords) {
      enriched.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
    } else if (req.query.sortBy === 'expiry') {
      enriched.sort((a, b) => new Date(a.expiryTime).getTime() - new Date(b.expiryTime).getTime());
    }

    const total = enriched.length;
    const paginated = enriched.slice(skip, skip + limit);

    return sendSuccess(res, paginated, 'Active offers retrieved', 200, buildPaginationMeta(total, page, limit));
  } catch (err) {
    next(err);
  }
}

export async function listMyOffers(req: Request, res: Response, next: NextFunction) {
  try {
    await deactivateExpiredOffers();
    const vendor = await prisma.vendor.findUnique({ where: { userId: req.user!.userId } });
    if (!vendor) throw AppError.notFound('Vendor profile not found');

    const now = new Date();
    const offers = await prisma.offer.findMany({
      where: { vendorId: vendor.id },
      include: {
        product: { include: { category: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return sendSuccess(
      res,
      offers.map((o) => ({
        ...o,
        isExpired: new Date(o.expiryTime) <= now,
      }))
    );
  } catch (err) {
    next(err);
  }
}

export async function createOffer(req: Request, res: Response, next: NextFunction) {
  try {
    const vendor = await prisma.vendor.findUnique({ where: { userId: req.user!.userId } });
    if (!vendor) throw AppError.notFound('Vendor profile not found');

    const { productId, title, description, originalPrice, discountedPrice, quantityAvailable, startTime, expiryTime } =
      req.body;

    if (discountedPrice >= originalPrice) {
      throw AppError.badRequest('Discounted price must be lower than the original price');
    }

    const parsedStart = startTime ? new Date(startTime) : new Date();
    const parsedExpiry = new Date(expiryTime);
    if (Number.isNaN(parsedStart.getTime())) {
      throw AppError.badRequest('Invalid offer start time');
    }
    if (Number.isNaN(parsedExpiry.getTime()) || parsedExpiry <= parsedStart) {
      throw AppError.badRequest('Offer expiry time must be after the start time');
    }
    if (parsedExpiry <= new Date()) {
      throw AppError.badRequest('Offer expiry time must be in the future');
    }

    const product = await prisma.product.findFirst({
      where: { id: productId, vendorId: vendor.id },
    });
    if (!product) throw AppError.notFound('Selected product not found in your shop');

    const discountPercentage = Math.round(((originalPrice - discountedPrice) / originalPrice) * 100);

    const offer = await prisma.offer.create({
      data: {
        vendorId: vendor.id,
        productId,
        title: title || `${discountPercentage}% off ${product.name}`,
        description: description || null,
        originalPrice,
        discountedPrice,
        discountPercentage,
        quantityAvailable,
        startTime: parsedStart,
        expiryTime: parsedExpiry,
        isActive: true,
      },
      include: {
        vendor: { select: { id: true, shopName: true, city: true } },
        product: { include: { category: true } },
      },
    });

    emitEvent('offer:updated', { action: 'created', offer }, 'marketplace');
    return sendSuccess(res, offer, 'Discount offer published successfully', 201);
  } catch (err) {
    next(err);
  }
}

export async function updateOffer(req: Request, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    const isAdmin = req.user!.role === 'ADMIN';
    const vendor = isAdmin
      ? null
      : await prisma.vendor.findUnique({ where: { userId: req.user!.userId } });
    if (!isAdmin && !vendor) throw AppError.notFound('Vendor profile not found');

    const existing = await prisma.offer.findUnique({ where: { id } });
    if (!existing) throw AppError.notFound('Offer not found');
    if (!isAdmin && existing.vendorId !== vendor!.id) {
      throw AppError.forbidden('You can only edit your own offers');
    }

    const originalPrice = req.body.originalPrice ?? existing.originalPrice;
    const discountedPrice = req.body.discountedPrice ?? existing.discountedPrice;
    if (discountedPrice >= originalPrice) {
      throw AppError.badRequest('Discounted price must be lower than original price');
    }

    const discountPercentage = Math.round(((originalPrice - discountedPrice) / originalPrice) * 100);
    const nextStart = req.body.startTime ? new Date(req.body.startTime) : existing.startTime;
    const nextExpiry = req.body.expiryTime ? new Date(req.body.expiryTime) : existing.expiryTime;

    if (Number.isNaN(nextStart.getTime())) {
      throw AppError.badRequest('Invalid offer start time');
    }
    if (Number.isNaN(nextExpiry.getTime()) || nextExpiry <= nextStart) {
      throw AppError.badRequest('Expiry time must be after start time');
    }

    const isActive =
      req.body.isActive !== undefined
        ? req.body.isActive && nextExpiry > new Date()
        : existing.isActive && nextExpiry > new Date();

    const updated = await prisma.offer.update({
      where: { id },
      data: {
        ...(req.body.title !== undefined ? { title: req.body.title } : {}),
        ...(req.body.description !== undefined ? { description: req.body.description || null } : {}),
        ...(req.body.quantityAvailable !== undefined ? { quantityAvailable: req.body.quantityAvailable } : {}),
        originalPrice,
        discountedPrice,
        discountPercentage,
        startTime: nextStart,
        expiryTime: nextExpiry,
        isActive,
      },
      include: {
        product: { include: { category: true } },
        vendor: { select: { id: true, shopName: true, city: true } },
      },
    });

    emitEvent('offer:updated', { action: 'updated', offer: updated }, 'marketplace');
    return sendSuccess(res, updated, 'Offer updated successfully');
  } catch (err) {
    next(err);
  }
}

export async function deactivateOffer(req: Request, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    const vendor = await prisma.vendor.findUnique({ where: { userId: req.user!.userId } });

    const existing = await prisma.offer.findUnique({ where: { id } });
    if (!existing) throw AppError.notFound('Offer not found');
    if (req.user!.role !== 'ADMIN' && (!vendor || existing.vendorId !== vendor.id)) {
      throw AppError.forbidden('You can only deactivate your own offers');
    }

    const updated = await prisma.offer.update({
      where: { id },
      data: { isActive: false },
    });

    emitEvent('offer:updated', { action: 'deactivated', offerId: id }, 'marketplace');
    return sendSuccess(res, updated, 'Offer deactivated successfully');
  } catch (err) {
    next(err);
  }
}
