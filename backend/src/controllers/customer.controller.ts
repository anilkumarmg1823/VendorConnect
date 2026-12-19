import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/errors';
import { sendSuccess } from '../utils/response';
import { deactivateExpiredOffers } from '../utils/offerExpiry';
import { VENDOR_STATUSES } from '../constants';

export async function getCustomerProfile(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        language: true,
        createdAt: true,
        customerProfile: true,
      },
    });
    if (!user) throw AppError.notFound('Customer not found');
    return sendSuccess(res, user, 'Customer profile retrieved');
  } catch (err) {
    next(err);
  }
}

export async function updateCustomerProfile(req: Request, res: Response, next: NextFunction) {
  try {
    const { name, phone, language, address, city, state, pinCode, latitude, longitude } = req.body;
    const userId = req.user!.userId;

    const updated = await prisma.$transaction(async (tx) => {
      if (name !== undefined || phone !== undefined || language !== undefined) {
        await tx.user.update({
          where: { id: userId },
          data: {
            ...(name !== undefined ? { name } : {}),
            ...(phone !== undefined ? { phone: phone || null } : {}),
            ...(language !== undefined ? { language } : {}),
          },
        });
      }

      const profileData = {
        ...(address !== undefined ? { address: address || null } : {}),
        ...(city !== undefined ? { city: city || null } : {}),
        ...(state !== undefined ? { state: state || null } : {}),
        ...(pinCode !== undefined ? { pinCode: pinCode || null } : {}),
        ...(latitude !== undefined ? { latitude } : {}),
        ...(longitude !== undefined ? { longitude } : {}),
      };

      await tx.customerProfile.upsert({
        where: { userId },
        create: { userId, ...profileData },
        update: profileData,
      });

      return tx.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          language: true,
          createdAt: true,
          customerProfile: true,
        },
      });
    });

    return sendSuccess(res, updated, 'Profile updated successfully');
  } catch (err) {
    next(err);
  }
}

export async function getCustomerDashboard(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.userId;
    await deactivateExpiredOffers();

    const [recentEnquiries, enquiryCounts, nearbyOffers, approvedVendorCount] = await Promise.all([
      prisma.enquiry.findMany({
        where: { customerId: userId },
        include: {
          vendor: { select: { id: true, shopName: true, city: true, shopImage: true } },
          product: { select: { id: true, name: true, nameKn: true, price: true, unit: true } },
          responses: { orderBy: { createdAt: 'desc' }, take: 1 },
        },
        orderBy: { updatedAt: 'desc' },
        take: 5,
      }),
      prisma.enquiry.groupBy({
        by: ['status'],
        where: { customerId: userId },
        _count: true,
      }),
      prisma.offer.findMany({
        where: {
          isActive: true,
          expiryTime: { gt: new Date() },
          vendor: { verificationStatus: VENDOR_STATUSES.APPROVED },
        },
        include: {
          vendor: {
            select: { id: true, shopName: true, city: true, address: true, latitude: true, longitude: true },
          },
          product: {
            select: { id: true, name: true, nameKn: true, unit: true, image: true, category: true },
          },
        },
        orderBy: { discountPercentage: 'desc' },
        take: 6,
      }),
      prisma.vendor.count({ where: { verificationStatus: VENDOR_STATUSES.APPROVED } }),
    ]);

    const statusMap = { PENDING: 0, RESPONDED: 0, CLOSED: 0 };
    for (const c of enquiryCounts) {
      if (c.status in statusMap) {
        statusMap[c.status as keyof typeof statusMap] = c._count;
      }
    }

    return sendSuccess(res, {
      stats: {
        totalEnquiries: statusMap.PENDING + statusMap.RESPONDED + statusMap.CLOSED,
        pendingEnquiries: statusMap.PENDING,
        respondedEnquiries: statusMap.RESPONDED,
        closedEnquiries: statusMap.CLOSED,
        activeOffersCount: nearbyOffers.length,
        approvedVendorsCount: approvedVendorCount,
      },
      recentEnquiries,
      activeOffers: nearbyOffers,
    });
  } catch (err) {
    next(err);
  }
}
