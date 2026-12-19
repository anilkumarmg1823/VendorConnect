import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/errors';
import { buildPaginationMeta, parsePagination, sendSuccess } from '../utils/response';
import { calculateHaversineDistanceKm, isValidLatitude, isValidLongitude } from '../utils/geo';
import { buildPublicUploadPath, deleteUploadedFile } from '../middleware/upload';
import { emitEvent } from '../sockets';
import { AVAILABILITY_STATUSES, VENDOR_STATUSES } from '../constants';

function deriveAvailability(stockQuantity: number, requestedStatus?: string): string {
  if (requestedStatus) return requestedStatus;
  if (stockQuantity <= 0) return AVAILABILITY_STATUSES.OUT_OF_STOCK;
  if (stockQuantity <= 10) return AVAILABILITY_STATUSES.LIMITED_STOCK;
  return AVAILABILITY_STATUSES.AVAILABLE;
}

export async function listProducts(req: Request, res: Response, next: NextFunction) {
  try {
    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId.trim() : '';
    const vendorId = typeof req.query.vendorId === 'string' ? req.query.vendorId.trim() : '';
    const availability = typeof req.query.availability === 'string' ? req.query.availability.trim() : '';
    const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';
    const sortBy = typeof req.query.sortBy === 'string' ? req.query.sortBy : 'updatedAt';
    const minPrice = req.query.minPrice !== undefined && req.query.minPrice !== '' ? Number(req.query.minPrice) : undefined;
    const maxPrice = req.query.maxPrice !== undefined && req.query.maxPrice !== '' ? Number(req.query.maxPrice) : undefined;
    const lat = req.query.lat !== undefined ? Number(req.query.lat) : undefined;
    const lng = req.query.lng !== undefined ? Number(req.query.lng) : undefined;
    if (lat !== undefined && !isValidLatitude(lat)) {
      throw AppError.badRequest('Latitude must be between -90 and 90');
    }
    if (lng !== undefined && !isValidLongitude(lng)) {
      throw AppError.badRequest('Longitude must be between -180 and 180');
    }
    const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);

    const where: Record<string, unknown> = {
      isActive: true,
      vendor: {
        verificationStatus: VENDOR_STATUSES.APPROVED,
        user: { isActive: true },
        ...(city ? { city: { contains: city } } : {}),
      },
    };

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { nameKn: { contains: search } },
        { description: { contains: search } },
        { category: { name: { contains: search } } },
        { vendor: { shopName: { contains: search } } },
      ];
    }

    if (categoryId) where.categoryId = categoryId;
    if (vendorId) where.vendorId = vendorId;
    if (availability) where.availabilityStatus = availability;
    if (Number.isFinite(minPrice) || Number.isFinite(maxPrice)) {
      where.price = {
        ...(Number.isFinite(minPrice) ? { gte: minPrice } : {}),
        ...(Number.isFinite(maxPrice) ? { lte: maxPrice } : {}),
      };
    }

    const now = new Date();
    const products = await prisma.product.findMany({
      where,
      include: {
        category: true,
        vendor: {
          select: {
            id: true,
            shopName: true,
            ownerName: true,
            city: true,
            state: true,
            address: true,
            latitude: true,
            longitude: true,
            phone: true,
            verificationStatus: true,
          },
        },
        offers: {
          where: { isActive: true, expiryTime: { gt: now } },
          orderBy: { discountedPrice: 'asc' },
          take: 1,
        },
      },
      orderBy:
        sortBy === 'price_asc'
          ? { price: 'asc' }
          : sortBy === 'price_desc'
            ? { price: 'desc' }
            : sortBy === 'name'
              ? { name: 'asc' }
              : { updatedAt: 'desc' },
    });

    const enriched = products.map((p) => ({
      ...p,
      activeOffer: p.offers[0] ?? null,
      distanceKm: hasCoords
        ? calculateHaversineDistanceKm(lat!, lng!, p.vendor.latitude, p.vendor.longitude)
        : null,
    }));

    if (sortBy === 'distance' && hasCoords) {
      enriched.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
    }

    const total = enriched.length;
    const paginated = enriched.slice(skip, skip + limit);

    return sendSuccess(
      res,
      paginated,
      'Products retrieved successfully',
      200,
      buildPaginationMeta(total, page, limit)
    );
  } catch (err) {
    next(err);
  }
}

export async function compareProducts(req: Request, res: Response, next: NextFunction) {
  try {
    const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const sortBy = typeof req.query.sortBy === 'string' ? req.query.sortBy : 'price';
    const lat = req.query.lat !== undefined ? Number(req.query.lat) : undefined;
    const lng = req.query.lng !== undefined ? Number(req.query.lng) : undefined;
    if (lat !== undefined && !isValidLatitude(lat)) {
      throw AppError.badRequest('Latitude must be between -90 and 90');
    }
    if (lng !== undefined && !isValidLongitude(lng)) {
      throw AppError.badRequest('Longitude must be between -180 and 180');
    }
    const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);

    if (!query) {
      // Return popular comparable product names
      const grouped = await prisma.product.findMany({
        where: {
          isActive: true,
          vendor: { verificationStatus: VENDOR_STATUSES.APPROVED, user: { isActive: true } },
        },
        select: { name: true, nameKn: true, unit: true },
      });

      const counts = new Map<string, { name: string; nameKn: string | null; count: number; units: Set<string> }>();
      for (const item of grouped) {
        const key = item.name.toLowerCase();
        const existing = counts.get(key);
        if (existing) {
          existing.count += 1;
          existing.units.add(item.unit);
        } else {
          counts.set(key, { name: item.name, nameKn: item.nameKn, count: 1, units: new Set([item.unit]) });
        }
      }

      const suggestions = Array.from(counts.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 12)
        .map((s) => ({
          name: s.name,
          nameKn: s.nameKn,
          vendorCount: s.count,
          units: Array.from(s.units),
        }));

      return sendSuccess(res, {
        query: '',
        items: [],
        unitMismatch: false,
        unitsFound: [],
        summary: null,
        suggestions,
      });
    }

    const now = new Date();
    const matches = await prisma.product.findMany({
      where: {
        isActive: true,
        vendor: { verificationStatus: VENDOR_STATUSES.APPROVED, user: { isActive: true } },
        OR: [{ name: { contains: query } }, { nameKn: { contains: query } }],
      },
      include: {
        category: true,
        vendor: {
          select: {
            id: true,
            shopName: true,
            city: true,
            address: true,
            latitude: true,
            longitude: true,
            phone: true,
          },
        },
        offers: {
          where: { isActive: true, expiryTime: { gt: now } },
          orderBy: { discountedPrice: 'asc' },
          take: 1,
        },
      },
    });

    const unitsFound = Array.from(new Set(matches.map((m) => m.unit)));
    const unitMismatch = unitsFound.length > 1;

    const items = matches.map((m) => {
      const activeOffer = m.offers[0] ?? null;
      const effectivePrice = activeOffer ? activeOffer.discountedPrice : m.price;
      const distanceKm = hasCoords
        ? calculateHaversineDistanceKm(lat!, lng!, m.vendor.latitude, m.vendor.longitude)
        : null;

      return {
        productId: m.id,
        name: m.name,
        nameKn: m.nameKn,
        unit: m.unit,
        price: m.price,
        effectivePrice,
        activeOffer,
        stockQuantity: m.stockQuantity,
        availabilityStatus: m.availabilityStatus,
        category: m.category,
        image: m.image,
        updatedAt: m.updatedAt,
        vendor: m.vendor,
        distanceKm,
      };
    });

    if (sortBy === 'distance' && hasCoords) {
      items.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
    } else if (!unitMismatch) {
      items.sort((a, b) => a.effectivePrice - b.effectivePrice);
    } else {
      // Group by unit first when units are incompatible
      items.sort((a, b) => a.unit.localeCompare(b.unit) || a.effectivePrice - b.effectivePrice);
    }

    const availableSameUnit = !unitMismatch ? items.filter((i) => i.availabilityStatus !== AVAILABILITY_STATUSES.OUT_OF_STOCK) : [];
    const lowestPrice = availableSameUnit.length > 0 ? Math.min(...availableSameUnit.map((i) => i.effectivePrice)) : null;
    const highestPrice = availableSameUnit.length > 0 ? Math.max(...availableSameUnit.map((i) => i.effectivePrice)) : null;

    return sendSuccess(res, {
      query,
      items,
      unitMismatch,
      unitsFound,
      unitWarning: unitMismatch
        ? `Incompatible measurement units detected (${unitsFound.join(', ')}). Direct price ranking is paused until you compare items with matching units.`
        : null,
      summary:
        !unitMismatch && items.length > 0
          ? {
              unit: unitsFound[0],
              lowestPrice,
              highestPrice,
              vendorCount: items.length,
              savings:
                lowestPrice !== null && highestPrice !== null
                  ? Math.round((highestPrice - lowestPrice) * 100) / 100
                  : 0,
            }
          : null,
    });
  } catch (err) {
    next(err);
  }
}

export async function getProductById(req: Request, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        vendor: true,
        offers: {
          where: { isActive: true, expiryTime: { gt: new Date() } },
          orderBy: { discountedPrice: 'asc' },
        },
        availabilityHistory: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });
    if (!product) {
      throw AppError.notFound('Product not found');
    }
    return sendSuccess(res, product);
  } catch (err) {
    next(err);
  }
}

export async function listMyProducts(req: Request, res: Response, next: NextFunction) {
  try {
    const vendor = await prisma.vendor.findUnique({ where: { userId: req.user!.userId } });
    if (!vendor) throw AppError.notFound('Vendor profile not found');

    const products = await prisma.product.findMany({
      where: { vendorId: vendor.id },
      include: {
        category: true,
        _count: { select: { offers: true, enquiries: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return sendSuccess(res, products);
  } catch (err) {
    next(err);
  }
}

export async function createProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const vendor = await prisma.vendor.findUnique({ where: { userId: req.user!.userId } });
    if (!vendor) throw AppError.notFound('Vendor profile not found');

    const { name, nameKn, description, categoryId, unit, price, stockQuantity, availabilityStatus } = req.body;

    const category = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!category) throw AppError.badRequest('Invalid category selected');

    const computedStatus = deriveAvailability(stockQuantity, availabilityStatus);

    const product = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          vendorId: vendor.id,
          categoryId,
          name,
          nameKn: nameKn || null,
          description: description || null,
          unit,
          price,
          stockQuantity,
          availabilityStatus: computedStatus,
        },
        include: { category: true, vendor: { select: { id: true, shopName: true } } },
      });

      await tx.productAvailabilityHistory.create({
        data: {
          productId: created.id,
          newPrice: price,
          newQuantity: stockQuantity,
          newStatus: computedStatus,
          source: 'MANUAL',
          note: 'Product created',
        },
      });

      return created;
    });

    emitEvent('product:updated', { action: 'created', product }, 'marketplace');
    return sendSuccess(res, product, 'Product created successfully', 201);
  } catch (err) {
    next(err);
  }
}

export async function updateProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    const vendor = await prisma.vendor.findUnique({ where: { userId: req.user!.userId } });
    if (!vendor) throw AppError.notFound('Vendor profile not found');

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) throw AppError.notFound('Product not found');
    if (existing.vendorId !== vendor.id) {
      throw AppError.forbidden('You can only edit your own products');
    }

    const { source, note, ...fields } = req.body;
    const nextPrice = fields.price ?? existing.price;
    const nextQuantity = fields.stockQuantity ?? existing.stockQuantity;
    const nextStatus =
      fields.availabilityStatus ??
      (fields.stockQuantity !== undefined ? deriveAvailability(nextQuantity) : existing.availabilityStatus);

    const updated = await prisma.$transaction(async (tx) => {
      const prod = await tx.product.update({
        where: { id },
        data: {
          ...fields,
          ...(fields.nameKn !== undefined ? { nameKn: fields.nameKn || null } : {}),
          ...(fields.description !== undefined ? { description: fields.description || null } : {}),
          price: nextPrice,
          stockQuantity: nextQuantity,
          availabilityStatus: nextStatus,
        },
        include: { category: true, vendor: { select: { id: true, shopName: true } } },
      });

      if (
        nextPrice !== existing.price ||
        nextQuantity !== existing.stockQuantity ||
        nextStatus !== existing.availabilityStatus
      ) {
        await tx.productAvailabilityHistory.create({
          data: {
            productId: prod.id,
            previousPrice: existing.price,
            newPrice: nextPrice,
            previousQuantity: existing.stockQuantity,
            newQuantity: nextQuantity,
            previousStatus: existing.availabilityStatus,
            newStatus: nextStatus,
            source: source || 'MANUAL',
            note: note || 'Product details updated',
          },
        });
      }

      return prod;
    });

    emitEvent('product:updated', { action: 'updated', product: updated }, 'marketplace');
    return sendSuccess(res, updated, 'Product updated successfully');
  } catch (err) {
    next(err);
  }
}

export async function updateProductAvailability(req: Request, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    const vendor = await prisma.vendor.findUnique({ where: { userId: req.user!.userId } });
    if (!vendor) throw AppError.notFound('Vendor profile not found');

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) throw AppError.notFound('Product not found');
    if (existing.vendorId !== vendor.id) {
      throw AppError.forbidden('You can only update your own products');
    }

    const { price, stockQuantity, availabilityStatus, source, note } = req.body;
    const nextPrice = price ?? existing.price;
    const nextQuantity =
      availabilityStatus === AVAILABILITY_STATUSES.OUT_OF_STOCK && stockQuantity === undefined
        ? 0
        : (stockQuantity ?? existing.stockQuantity);
    const nextStatus =
      availabilityStatus ??
      (stockQuantity !== undefined ? deriveAvailability(nextQuantity) : existing.availabilityStatus);

    const updated = await prisma.$transaction(async (tx) => {
      const prod = await tx.product.update({
        where: { id },
        data: {
          price: nextPrice,
          stockQuantity: nextQuantity,
          availabilityStatus: nextStatus,
        },
        include: { category: true, vendor: { select: { id: true, shopName: true } } },
      });

      await tx.productAvailabilityHistory.create({
        data: {
          productId: prod.id,
          previousPrice: existing.price,
          newPrice: nextPrice,
          previousQuantity: existing.stockQuantity,
          newQuantity: nextQuantity,
          previousStatus: existing.availabilityStatus,
          newStatus: nextStatus,
          source: source || 'MANUAL',
          note: note || `Availability updated via ${source || 'MANUAL'}`,
        },
      });

      return prod;
    });

    emitEvent('product:updated', { action: 'availability', product: updated }, 'marketplace');
    return sendSuccess(res, updated, 'Product availability updated successfully');
  } catch (err) {
    next(err);
  }
}

export async function uploadProductImage(req: Request, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    if (!req.file) throw AppError.badRequest('Please upload a valid image file');

    const vendor = await prisma.vendor.findUnique({ where: { userId: req.user!.userId } });
    if (!vendor) throw AppError.notFound('Vendor profile not found');

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) throw AppError.notFound('Product not found');
    if (existing.vendorId !== vendor.id) {
      throw AppError.forbidden('You can only update your own products');
    }

    const oldImage = existing.image;
    const newImage = buildPublicUploadPath(req.file.filename);

    const updated = await prisma.product.update({
      where: { id },
      data: { image: newImage },
      include: { category: true },
    });

    if (oldImage) deleteUploadedFile(oldImage);
    return sendSuccess(res, updated, 'Product image uploaded successfully');
  } catch (err) {
    next(err);
  }
}

export async function deleteProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    const isAdmin = req.user!.role === 'ADMIN';
    const vendor = isAdmin
      ? null
      : await prisma.vendor.findUnique({ where: { userId: req.user!.userId } });
    if (!isAdmin && !vendor) throw AppError.notFound('Vendor profile not found');

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) throw AppError.notFound('Product not found');
    if (!isAdmin && existing.vendorId !== vendor!.id) {
      throw AppError.forbidden('You can only delete your own products');
    }

    await prisma.product.delete({ where: { id } });
    if (existing.image) deleteUploadedFile(existing.image);

    emitEvent('product:updated', { action: 'deleted', productId: id }, 'marketplace');
    return sendSuccess(res, { id }, 'Product deleted successfully');
  } catch (err) {
    next(err);
  }
}
