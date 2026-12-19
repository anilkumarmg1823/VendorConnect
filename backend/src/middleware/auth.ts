import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { verifyToken, JwtPayload } from '../utils/jwt';
import { AppError } from '../utils/errors';
import type { Role } from '../constants';

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload & { isActive: boolean };
    }
  }
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.slice(7).trim() || null;
}

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      throw AppError.unauthorized('Missing authentication token');
    }

    const decoded = verifyToken(token);
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, email: true, role: true, name: true, isActive: true },
    });

    if (!user) {
      throw AppError.unauthorized('User account no longer exists');
    }
    if (!user.isActive) {
      throw AppError.forbidden('Your account has been deactivated. Please contact support.');
    }

    req.user = {
      userId: user.id,
      email: user.email,
      role: user.role as Role,
      name: user.name,
      isActive: user.isActive,
    };
    next();
  } catch (err) {
    if (err instanceof AppError) {
      return next(err);
    }
    return next(AppError.unauthorized('Invalid or expired authentication token'));
  }
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!token) {
    return next();
  }
  try {
    const decoded = verifyToken(token);
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, email: true, role: true, name: true, isActive: true },
    });
    if (user && user.isActive) {
      req.user = {
        userId: user.id,
        email: user.email,
        role: user.role as Role,
        name: user.name,
        isActive: user.isActive,
      };
    }
  } catch {
    // Ignore invalid optional token and continue as unauthenticated
  }
  next();
}

export function authorize(...allowedRoles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(AppError.unauthorized());
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        AppError.forbidden(`Access restricted to: ${allowedRoles.join(', ')}`)
      );
    }
    next();
  };
}
