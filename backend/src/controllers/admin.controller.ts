import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/errors';
import { sendSuccess } from '../utils/response';
import { deactivateExpiredOffers } from '../utils/offerExpiry';
import { emitEvent } from '../sockets';
import { NOTIFICATION_TYPES, ROLES, VENDOR_STATUSES } from '../constants';

export async function getAdminDashboard(_req: Request, res: Response, next: NextFunction) {
  try {
    await deactivateExpiredOffers();
    const now = new Date();

    const [
      totalCustomers,
      totalVendors,
      pendingVendors,
      approvedVendors,
      rejectedVendors,
      totalProducts,
      totalCategories,
      totalEnquiries,
      pendingEnquiries,
      activeOffers,
      expiredOffers,
      recentVendors,
      categoriesWithCounts,
    ] = await Promise.all([
      prisma.user.count({ where: { role: ROLES.CUSTOMER } }),
      prisma.vendor.count(),
      prisma.vendor.count({ where: { verificationStatus: VENDOR_STATUSES.PENDING } }),
      prisma.vendor.count({ where: { verificationStatus: VENDOR_STATUSES.APPROVED } }),
      prisma.vendor.count({ where: { verificationStatus: VENDOR_STATUSES.REJECTED } }),
      prisma.product.count(),
      prisma.category.count(),
      prisma.enquiry.count(),
      prisma.enquiry.count({ where: { status: 'PENDING' } }),
      prisma.offer.count({ where: { isActive: true, expiryTime: { gt: now } } }),
      prisma.offer.count({ where: { OR: [{ isActive: false }, { expiryTime: { lte: now } }] } }),
      prisma.vendor.findMany({
        orderBy: { createdAt: 'desc' },
        take: 6,
        include: {
          user: { select: { isActive: true, createdAt: true } },
          _count: { select: { products: true, enquiries: true } },
        },
      }),
      prisma.category.findMany({
        include: { _count: { select: { products: true } } },
        orderBy: { name: 'asc' },
      }),
    ]);

    return sendSuccess(res, {
      stats: {
        totalCustomers,
        totalVendors,
        pendingVendors,
        approvedVendors,
        rejectedVendors,
        totalProducts,
        totalCategories,
        totalEnquiries,
        pendingEnquiries,
        activeOffers,
        expiredOffers,
      },
      vendorStatusChart: [
        { name: 'Approved', value: approvedVendors, color: '#166534' },
        { name: 'Pending', value: pendingVendors, color: '#ea580c' },
        { name: 'Rejected', value: rejectedVendors, color: '#dc2626' },
      ],
      categoryChart: categoriesWithCounts.map((c) => ({
        name: c.name,
        products: c._count.products,
      })),
      recentVendors,
    });
  } catch (err) {
    next(err);
  }
}

export async function listAllUsers(req: Request, res: Response, next: NextFunction) {
  try {
    const role = typeof req.query.role === 'string' ? req.query.role.trim() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const where: Record<string, unknown> = {};
    if (role) where.role = role;
    if (search) {
      where.OR = [{ name: { contains: search } }, { email: { contains: search } }];
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        language: true,
        isActive: true,
        createdAt: true,
        vendor: { select: { id: true, shopName: true, verificationStatus: true, city: true } },
        customerProfile: { select: { city: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return sendSuccess(res, users);
  } catch (err) {
    next(err);
  }
}

export async function toggleUserStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    const { isActive } = req.body;

    if (id === req.user!.userId && !isActive) {
      throw AppError.badRequest('You cannot deactivate your own admin account');
    }

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw AppError.notFound('User not found');

    const updated = await prisma.user.update({
      where: { id },
      data: { isActive },
      select: { id: true, name: true, email: true, role: true, isActive: true },
    });

    return sendSuccess(res, updated, `Account ${isActive ? 'activated' : 'deactivated'} successfully`);
  } catch (err) {
    next(err);
  }
}

export async function listAllVendors(req: Request, res: Response, next: NextFunction) {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const where: Record<string, unknown> = {};
    if (status) where.verificationStatus = status;

    const vendors = await prisma.vendor.findMany({
      where,
      include: {
        user: { select: { id: true, email: true, isActive: true, createdAt: true } },
        _count: { select: { products: true, enquiries: true, offers: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return sendSuccess(res, vendors);
  } catch (err) {
    next(err);
  }
}

export async function updateVendorApproval(req: Request, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    const { status, rejectionReason } = req.body;

    if (status === VENDOR_STATUSES.REJECTED && !rejectionReason?.trim()) {
      throw AppError.badRequest('Please provide a reason when rejecting a vendor');
    }

    const vendor = await prisma.vendor.findUnique({ where: { id } });
    if (!vendor) throw AppError.notFound('Vendor not found');

    const updated = await prisma.$transaction(async (tx) => {
      const saved = await tx.vendor.update({
        where: { id },
        data: {
          verificationStatus: status,
          rejectionReason: status === VENDOR_STATUSES.REJECTED ? rejectionReason.trim() : null,
        },
        include: {
          user: { select: { id: true, email: true, isActive: true } },
        },
      });

      const title =
        status === VENDOR_STATUSES.APPROVED
          ? 'Shop Approved!'
          : status === VENDOR_STATUSES.REJECTED
            ? 'Shop Verification Rejected'
            : 'Shop Status Updated';
      const message =
        status === VENDOR_STATUSES.APPROVED
          ? `Congratulations! ${vendor.shopName} is now live on VendorConnect.`
          : status === VENDOR_STATUSES.REJECTED
            ? `${vendor.shopName} was rejected: ${rejectionReason.trim()}`
            : `${vendor.shopName} status changed to ${status}.`;

      await tx.notification.create({
        data: {
          userId: vendor.userId,
          title,
          message,
          type: NOTIFICATION_TYPES.VENDOR_APPROVAL,
          link: '/vendor',
        },
      });

      return saved;
    });

    emitEvent('vendor:status', updated, `user:${vendor.userId}`);
    return sendSuccess(res, updated, `Vendor status updated to ${status}`);
  } catch (err) {
    next(err);
  }
}

export async function monitorMarketplace(_req: Request, res: Response, next: NextFunction) {
  try {
    await deactivateExpiredOffers();
    const [products, enquiries, offers] = await Promise.all([
      prisma.product.findMany({
        include: {
          category: { select: { name: true } },
          vendor: { select: { id: true, shopName: true, verificationStatus: true } },
        },
        orderBy: { updatedAt: 'desc' },
        take: 50,
      }),
      prisma.enquiry.findMany({
        include: {
          customer: { select: { name: true, email: true } },
          vendor: { select: { shopName: true } },
          product: { select: { name: true } },
          responses: { select: { id: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.offer.findMany({
        include: {
          vendor: { select: { shopName: true } },
          product: { select: { name: true, unit: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    ]);

    return sendSuccess(res, { products, enquiries, offers });
  } catch (err) {
    next(err);
  }
}
