import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/errors';
import { signToken } from '../utils/jwt';
import { sendSuccess } from '../utils/response';
import { NOTIFICATION_TYPES, ROLES, VENDOR_STATUSES } from '../constants';
import type { Role } from '../constants';

const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  language: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  vendor: {
    select: {
      id: true,
      ownerName: true,
      shopName: true,
      email: true,
      phone: true,
      description: true,
      address: true,
      city: true,
      state: true,
      pinCode: true,
      latitude: true,
      longitude: true,
      businessCategory: true,
      shopLogo: true,
      shopImage: true,
      verificationStatus: true,
      rejectionReason: true,
      openingHours: true,
    },
  },
  customerProfile: {
    select: {
      id: true,
      address: true,
      city: true,
      state: true,
      pinCode: true,
      latitude: true,
      longitude: true,
    },
  },
};

export async function registerCustomer(req: Request, res: Response, next: NextFunction) {
  try {
    const { name, email, password, phone, language, address, city, state, pinCode } = req.body;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw AppError.conflict('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        phone: phone || null,
        role: ROLES.CUSTOMER,
        language: language || 'en',
        isActive: true,
        customerProfile: {
          create: {
            address: address || null,
            city: city || null,
            state: state || null,
            pinCode: pinCode || null,
          },
        },
      },
      select: safeUserSelect,
    });

    const token = signToken({
      userId: user.id,
      email: user.email,
      role: user.role as Role,
      name: user.name,
    });

    return sendSuccess(res, { user, token }, 'Customer registered successfully', 201);
  } catch (err) {
    next(err);
  }
}

export async function registerVendor(req: Request, res: Response, next: NextFunction) {
  try {
    const {
      ownerName,
      shopName,
      email,
      password,
      phone,
      description,
      address,
      city,
      state,
      pinCode,
      latitude,
      longitude,
      businessCategory,
      openingHours,
      language,
    } = req.body;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw AppError.conflict('An account with this email already exists');
    }

    const existingVendor = await prisma.vendor.findUnique({ where: { email } });
    if (existingVendor) {
      throw AppError.conflict('A vendor shop with this email already exists');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          name: ownerName,
          email,
          passwordHash,
          phone,
          role: ROLES.VENDOR,
          language: language || 'en',
          isActive: true,
          vendor: {
            create: {
              ownerName,
              shopName,
              email,
              phone,
              description: description || null,
              address,
              city,
              state,
              pinCode,
              latitude,
              longitude,
              businessCategory,
              openingHours: openingHours || null,
              verificationStatus: VENDOR_STATUSES.PENDING,
            },
          },
        },
        select: safeUserSelect,
      });

      // Notify all admins of pending vendor registration
      const admins = await tx.user.findMany({
        where: { role: ROLES.ADMIN, isActive: true },
        select: { id: true },
      });

      if (admins.length > 0) {
        await tx.notification.createMany({
          data: admins.map((a) => ({
            userId: a.id,
            title: 'New Vendor Registration',
            message: `${shopName} (${ownerName}) is awaiting approval.`,
            type: NOTIFICATION_TYPES.VENDOR_APPROVAL,
            link: '/admin/vendors',
          })),
        });
      }

      return createdUser;
    });

    const token = signToken({
      userId: user.id,
      email: user.email,
      role: user.role as Role,
      name: user.name,
    });

    return sendSuccess(
      res,
      { user, token },
      'Vendor registered successfully. Your shop is pending admin approval.',
      201
    );
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        vendor: true,
        customerProfile: true,
      },
    });

    if (!user) {
      throw AppError.unauthorized('Invalid email or password');
    }

    const passwordValid = await bcrypt.compare(password, user.passwordHash);
    if (!passwordValid) {
      throw AppError.unauthorized('Invalid email or password');
    }

    if (!user.isActive) {
      throw AppError.forbidden('Your account has been deactivated. Please contact the administrator.');
    }

    const token = signToken({
      userId: user.id,
      email: user.email,
      role: user.role as Role,
      name: user.name,
    });

    const { passwordHash: _, ...safeUser } = user;

    return sendSuccess(res, { user: safeUser, token }, 'Login successful');
  } catch (err) {
    next(err);
  }
}

export async function getMe(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: safeUserSelect,
    });

    if (!user) {
      throw AppError.notFound('User not found');
    }

    return sendSuccess(res, user, 'Current user profile retrieved');
  } catch (err) {
    next(err);
  }
}

export async function logout(_req: Request, res: Response) {
  return sendSuccess(res, null, 'Logged out successfully');
}

export async function updateLanguage(req: Request, res: Response, next: NextFunction) {
  try {
    const { language } = req.body as { language?: string };
    if (language !== 'en' && language !== 'kn') {
      throw AppError.badRequest('Language must be "en" or "kn"');
    }

    const user = await prisma.user.update({
      where: { id: req.user!.userId },
      data: { language },
      select: safeUserSelect,
    });

    return sendSuccess(res, user, 'Language preference updated');
  } catch (err) {
    next(err);
  }
}
