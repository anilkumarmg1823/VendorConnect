import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/errors';
import { buildPaginationMeta, parsePagination, sendSuccess } from '../utils/response';
import { calculateHaversineDistanceKm, isValidLatitude, isValidLongitude } from '../utils/geo';
import { buildPublicUploadPath, deleteUploadedFile } from '../middleware/upload';
import { deactivateExpiredOffers } from '../utils/offerExpiry';
import { AVAILABILITY_STATUSES, ENQUIRY_STATUSES, VENDOR_STATUSES } from '../constants';

export async function listPublicVendors(req: Request, res: Response, next: NextFunction) {
  try {
    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const lat = req.query.lat !== undefined ? Number(req.query.lat) : undefined;
    const lng = req.query.lng !== undefined ? Number(req.query.lng) : undefined;
    if (lat !== undefined && !isValidLatitude(lat)) {
      throw AppError.badRequest('Latitude must be between -90 and 90');
    }
    if (lng !== undefined && !isValidLongitude(lng)) {
      throw AppError.badRequest('Longitude must be between -180 and 180');
    }
    const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);
    const maxDistance = req.query.maxDistance ? Number(req.query.maxDistance) : undefined;

    const where: Record<string, unknown> = {
      verificationStatus: VENDOR_STATUSES.APPROVED,
      user: { isActive: true },
    };

    if (search) {
      where.OR = [
        { shopName: { contains: search } },
        { ownerName: { contains: search } },
        { description: { contains: search } },
        { businessCategory: { contains: search } },
        { address: { contains: search } },
      ];
    }

    if (city) {
      where.city = { contains: city };
    }

    if (category) {
      where.businessCategory = { contains: category };
    }

    const allVendors = await prisma.vendor.findMany({
      where,
      include: {
        _count: {
          select: {
            products: { where: { isActive: true } },
            offers: { where: { isActive: true, expiryTime: { gt: new Date() } } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    let enriched = allVendors.map((v) => ({
      ...v,
      distanceKm: hasCoords
        ? calculateHaversineDistanceKm(lat!, lng!, v.latitude, v.longitude)
        : null,
    }));

    if (hasCoords && Number.isFinite(maxDistance) && (maxDistance as number) > 0) {
      enriched = enriched.filter((v) => v.distanceKm !== null && v.distanceKm <= maxDistance!);
    }

    if (hasCoords) {
      enriched.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
    }

    const total = enriched.length;
    const paginated = enriched.slice(skip, skip + limit);

    return sendSuccess(
      res,
      paginated,
      'Vendors retrieved successfully',
      200,
      buildPaginationMeta(total, page, limit)
    );
  } catch (err) {
    next(err);
  }
}

export async function getVendorById(req: Request, res: Response, next: NextFunction) {
  try {
    await deactivateExpiredOffers();
    const id = String(req.params.id);
    const lat = req.query.lat !== undefined ? Number(req.query.lat) : undefined;
    const lng = req.query.lng !== undefined ? Number(req.query.lng) : undefined;
    const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);

    const vendor = await prisma.vendor.findUnique({
      where: { id },
      include: {
        products: {
          where: { isActive: true },
          include: { category: true },
          orderBy: { updatedAt: 'desc' },
        },
        offers: {
          where: { isActive: true, expiryTime: { gt: new Date() } },
          include: { product: { select: { id: true, name: true, nameKn: true, unit: true, image: true } } },
          orderBy: { expiryTime: 'asc' },
        },
      },
    });

    if (!vendor) {
      throw AppError.notFound('Vendor not found');
    }

    const isOwner = req.user?.userId === vendor.userId;
    const isAdmin = req.user?.role === 'ADMIN';

    if (vendor.verificationStatus !== VENDOR_STATUSES.APPROVED && !isOwner && !isAdmin) {
      throw AppError.notFound('Vendor not available in the public marketplace');
    }

    return sendSuccess(res, {
      ...vendor,
      distanceKm: hasCoords
        ? calculateHaversineDistanceKm(lat!, lng!, vendor.latitude, vendor.longitude)
        : null,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyVendorProfile(req: Request, res: Response, next: NextFunction) {
  try {
    const vendor = await prisma.vendor.findUnique({
      where: { userId: req.user!.userId },
      include: {
        _count: {
          select: { products: true, enquiries: true, offers: true },
        },
      },
    });
    if (!vendor) {
      throw AppError.notFound('Vendor shop profile not found');
    }
    return sendSuccess(res, vendor);
  } catch (err) {
    next(err);
  }
}

export async function updateMyVendorProfile(req: Request, res: Response, next: NextFunction) {
  try {
    const vendor = await prisma.vendor.findUnique({
      where: { userId: req.user!.userId },
    });
    if (!vendor) {
      throw AppError.notFound('Vendor shop profile not found');
    }

    const updated = await prisma.vendor.update({
      where: { id: vendor.id },
      data: req.body,
    });

    return sendSuccess(res, updated, 'Shop profile updated successfully');
  } catch (err) {
    next(err);
  }
}

export async function uploadVendorImage(req: Request, res: Response, next: NextFunction) {
  try {
    const field = req.query.type === 'logo' ? 'shopLogo' : 'shopImage';
    if (!req.file) {
      throw AppError.badRequest('Please select an image file to upload');
    }

    const vendor = await prisma.vendor.findUnique({
      where: { userId: req.user!.userId },
    });
    if (!vendor) {
      throw AppError.notFound('Vendor shop profile not found');
    }

    const oldPath = vendor[field];
    const newPath = buildPublicUploadPath(req.file.filename);

    const updated = await prisma.vendor.update({
      where: { id: vendor.id },
      data: { [field]: newPath },
    });

    if (oldPath) {
      deleteUploadedFile(oldPath);
    }

    return sendSuccess(res, updated, 'Shop image uploaded successfully');
  } catch (err) {
    next(err);
  }
}

export async function getVendorDashboard(req: Request, res: Response, next: NextFunction) {
  try {
    await deactivateExpiredOffers();
    const vendor = await prisma.vendor.findUnique({
      where: { userId: req.user!.userId },
    });
    if (!vendor) {
      throw AppError.notFound('Vendor shop profile not found');
    }

    const now = new Date();
    const [
      totalProducts,
      availableProducts,
      limitedStockProducts,
      outOfStockProducts,
      totalEnquiries,
      pendingEnquiries,
      respondedEnquiries,
      activeOffers,
      expiredOffers,
      recentEnquiries,
      recentUpdates,
    ] = await Promise.all([
      prisma.product.count({ where: { vendorId: vendor.id, isActive: true } }),
      prisma.product.count({
        where: { vendorId: vendor.id, isActive: true, availabilityStatus: AVAILABILITY_STATUSES.AVAILABLE },
      }),
      prisma.product.count({
        where: { vendorId: vendor.id, isActive: true, availabilityStatus: AVAILABILITY_STATUSES.LIMITED_STOCK },
      }),
      prisma.product.count({
        where: { vendorId: vendor.id, isActive: true, availabilityStatus: AVAILABILITY_STATUSES.OUT_OF_STOCK },
      }),
      prisma.enquiry.count({ where: { vendorId: vendor.id } }),
      prisma.enquiry.count({ where: { vendorId: vendor.id, status: ENQUIRY_STATUSES.PENDING } }),
      prisma.enquiry.count({ where: { vendorId: vendor.id, status: ENQUIRY_STATUSES.RESPONDED } }),
      prisma.offer.count({
        where: { vendorId: vendor.id, isActive: true, expiryTime: { gt: now } },
      }),
      prisma.offer.count({
        where: {
          vendorId: vendor.id,
          OR: [{ isActive: false }, { expiryTime: { lte: now } }],
        },
      }),
      prisma.enquiry.findMany({
        where: { vendorId: vendor.id },
        include: {
          customer: { select: { id: true, name: true, email: true } },
          product: { select: { id: true, name: true, nameKn: true, price: true, unit: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      prisma.productAvailabilityHistory.findMany({
        where: { product: { vendorId: vendor.id } },
        include: {
          product: { select: { id: true, name: true, nameKn: true, unit: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 8,
      }),
    ]);

    return sendSuccess(res, {
      vendor,
      stats: {
        totalProducts,
        availableProducts,
        limitedStockProducts,
        outOfStockProducts,
        totalEnquiries,
        pendingEnquiries,
        respondedEnquiries,
        activeOffers,
        expiredOffers,
      },
      availabilityBreakdown: [
        { name: 'Available', value: availableProducts, color: '#166534' },
        { name: 'Limited Stock', value: limitedStockProducts, color: '#ea580c' },
        { name: 'Out of Stock', value: outOfStockProducts, color: '#dc2626' },
      ],
      offerBreakdown: [
        { name: 'Active Offers', value: activeOffers, color: '#15803d' },
        { name: 'Expired / Inactive', value: expiredOffers, color: '#9ca3af' },
      ],
      recentEnquiries,
      recentUpdates,
    });
  } catch (err) {
    next(err);
  }
}
