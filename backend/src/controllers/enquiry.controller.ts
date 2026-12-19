import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/errors';
import { buildPaginationMeta, parsePagination, sendSuccess } from '../utils/response';
import { emitEvent } from '../sockets';
import { ENQUIRY_STATUSES, NOTIFICATION_TYPES, ROLES, VENDOR_STATUSES } from '../constants';

export async function createEnquiry(req: Request, res: Response, next: NextFunction) {
  try {
    const { vendorId, productId, subject, message } = req.body;
    const customerId = req.user!.userId;

    const vendor = await prisma.vendor.findUnique({ where: { id: vendorId } });
    if (!vendor || vendor.verificationStatus !== VENDOR_STATUSES.APPROVED) {
      throw AppError.notFound('Approved vendor not found');
    }

    if (productId) {
      const product = await prisma.product.findFirst({
        where: { id: productId, vendorId: vendor.id },
      });
      if (!product) {
        throw AppError.badRequest('Selected product does not belong to this vendor');
      }
    }

    const enquiry = await prisma.$transaction(async (tx) => {
      const created = await tx.enquiry.create({
        data: {
          customerId,
          vendorId,
          productId: productId || null,
          subject: subject || null,
          message,
          status: ENQUIRY_STATUSES.PENDING,
        },
        include: {
          customer: { select: { id: true, name: true, email: true, phone: true } },
          vendor: { select: { id: true, shopName: true, ownerName: true, userId: true } },
          product: { select: { id: true, name: true, nameKn: true, price: true, unit: true } },
          responses: true,
        },
      });

      await tx.notification.create({
        data: {
          userId: vendor.userId,
          title: 'New Customer Enquiry',
          message: `${req.user!.name} sent an enquiry${created.product ? ` about ${created.product.name}` : ''}.`,
          type: NOTIFICATION_TYPES.ENQUIRY,
          link: '/vendor/enquiries',
        },
      });

      return created;
    });

    emitEvent('enquiry:new', enquiry, `user:${vendor.userId}`);
    return sendSuccess(res, enquiry, 'Enquiry submitted successfully', 201);
  } catch (err) {
    next(err);
  }
}

export async function listMyEnquiries(req: Request, res: Response, next: NextFunction) {
  try {
    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';

    const where: Record<string, unknown> = {
      customerId: req.user!.userId,
    };
    if (status) where.status = status;

    const [total, enquiries] = await Promise.all([
      prisma.enquiry.count({ where }),
      prisma.enquiry.findMany({
        where,
        include: {
          vendor: { select: { id: true, shopName: true, city: true, phone: true, address: true } },
          product: { select: { id: true, name: true, nameKn: true, price: true, unit: true, image: true } },
          responses: {
            include: { responder: { select: { id: true, name: true, role: true } } },
            orderBy: { createdAt: 'asc' },
          },
        },
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    return sendSuccess(res, enquiries, 'Enquiries retrieved', 200, buildPaginationMeta(total, page, limit));
  } catch (err) {
    next(err);
  }
}

export async function listVendorEnquiries(req: Request, res: Response, next: NextFunction) {
  try {
    const vendor = await prisma.vendor.findUnique({ where: { userId: req.user!.userId } });
    if (!vendor) throw AppError.notFound('Vendor shop profile not found');

    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';

    const where: Record<string, unknown> = { vendorId: vendor.id };
    if (status) where.status = status;

    const [total, enquiries] = await Promise.all([
      prisma.enquiry.count({ where }),
      prisma.enquiry.findMany({
        where,
        include: {
          customer: { select: { id: true, name: true, email: true, phone: true } },
          product: { select: { id: true, name: true, nameKn: true, price: true, unit: true, image: true } },
          responses: {
            include: { responder: { select: { id: true, name: true, role: true } } },
            orderBy: { createdAt: 'asc' },
          },
        },
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    return sendSuccess(res, enquiries, 'Vendor enquiries retrieved', 200, buildPaginationMeta(total, page, limit));
  } catch (err) {
    next(err);
  }
}

export async function respondToEnquiry(req: Request, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    const { message, status } = req.body;

    const enquiry = await prisma.enquiry.findUnique({
      where: { id },
      include: { vendor: true, product: true },
    });
    if (!enquiry) throw AppError.notFound('Enquiry not found');

    const isVendorOwner = enquiry.vendor.userId === req.user!.userId;
    const isCustomerOwner = enquiry.customerId === req.user!.userId;
    const isAdmin = req.user!.role === ROLES.ADMIN;

    if (!isVendorOwner && !isCustomerOwner && !isAdmin) {
      throw AppError.forbidden('Not authorized to respond to this enquiry');
    }
    if (enquiry.status === ENQUIRY_STATUSES.CLOSED) {
      throw AppError.badRequest('Cannot respond to a closed enquiry');
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.enquiryResponse.create({
        data: {
          enquiryId: id,
          responderId: req.user!.userId,
          message,
        },
      });

      const nextStatus = isVendorOwner || isAdmin ? status || ENQUIRY_STATUSES.RESPONDED : enquiry.status;
      const result = await tx.enquiry.update({
        where: { id },
        data: { status: nextStatus },
        include: {
          customer: { select: { id: true, name: true, email: true, phone: true } },
          vendor: { select: { id: true, shopName: true, ownerName: true, userId: true } },
          product: { select: { id: true, name: true, nameKn: true, price: true, unit: true } },
          responses: {
            include: { responder: { select: { id: true, name: true, role: true } } },
            orderBy: { createdAt: 'asc' },
          },
        },
      });

      const recipientUserId = isVendorOwner ? enquiry.customerId : enquiry.vendor.userId;
      await tx.notification.create({
        data: {
          userId: recipientUserId,
          title: isVendorOwner ? 'Vendor Responded to Enquiry' : 'Customer Follow-up',
          message: `${req.user!.name} replied to the enquiry${enquiry.product ? ` for ${enquiry.product.name}` : ''}.`,
          type: NOTIFICATION_TYPES.ENQUIRY,
          link: isVendorOwner ? '/customer/enquiries' : '/vendor/enquiries',
        },
      });

      return result;
    });

    const recipientId = isVendorOwner ? enquiry.customerId : enquiry.vendor.userId;
    emitEvent('enquiry:updated', updated, `user:${recipientId}`);

    return sendSuccess(res, updated, 'Response sent successfully');
  } catch (err) {
    next(err);
  }
}

export async function updateEnquiryStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const id = String(req.params.id);
    const { status } = req.body;

    const enquiry = await prisma.enquiry.findUnique({
      where: { id },
      include: { vendor: true },
    });
    if (!enquiry) throw AppError.notFound('Enquiry not found');

    const isVendorOwner = enquiry.vendor.userId === req.user!.userId;
    const isAdmin = req.user!.role === ROLES.ADMIN;
    if (!isVendorOwner && !isAdmin) {
      throw AppError.forbidden('Only the vendor or admin can change enquiry status');
    }

    const updated = await prisma.enquiry.update({
      where: { id },
      data: { status },
      include: {
        customer: { select: { id: true, name: true, email: true } },
        product: { select: { id: true, name: true, unit: true, price: true } },
        responses: {
          include: { responder: { select: { id: true, name: true, role: true } } },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    emitEvent('enquiry:updated', updated, `user:${enquiry.customerId}`);
    return sendSuccess(res, updated, 'Enquiry status updated');
  } catch (err) {
    next(err);
  }
}
