import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import { ALLOWED_ORIGINS } from './constants';
import { env } from './config/env';
import { swaggerDocument } from './config/swagger';
import { uploadDirectory } from './middleware/upload';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

import authRoutes from './routes/auth.routes';
import customerRoutes from './routes/customer.routes';
import vendorRoutes from './routes/vendor.routes';
import productRoutes from './routes/product.routes';
import categoryRoutes from './routes/category.routes';
import enquiryRoutes from './routes/enquiry.routes';
import offerRoutes from './routes/offer.routes';
import locationRoutes from './routes/location.routes';
import adminRoutes from './routes/admin.routes';
import notificationRoutes from './routes/notification.routes';

export function isOriginAllowed(origin: string | undefined, nodeEnv = env.NODE_ENV): boolean {
  if (!origin) return true;
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  if (nodeEnv === 'test') return true;
  return false;
}

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (isOriginAllowed(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  if (env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  // Rate limiting (relaxed in test environment)
  if (env.NODE_ENV !== 'test') {
    const apiLimiter = rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 500,
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        success: false,
        message: 'Too many requests from this IP, please try again later.',
        code: 'RATE_LIMITED',
      },
    });
    app.use('/api', apiLimiter);
  }

  // Static uploads serving
  app.use('/uploads', express.static(uploadDirectory));

  // Swagger OpenAPI docs
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      message: 'VendorConnect API is running',
      timestamp: new Date().toISOString(),
      environment: env.NODE_ENV,
    });
  });

  // REST API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/customers', customerRoutes);
  app.use('/api/vendors', vendorRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/enquiries', enquiryRoutes);
  app.use('/api/offers', offerRoutes);
  app.use('/api/locations', locationRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/notifications', notificationRoutes);

  // Error handlers
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
