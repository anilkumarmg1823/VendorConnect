import { Router } from 'express';
import {
  getMyVendorProfile,
  getVendorById,
  getVendorDashboard,
  listPublicVendors,
  updateMyVendorProfile,
  uploadVendorImage,
} from '../controllers/vendor.controller';
import { authenticate, authorize, optionalAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { imageUpload, verifyUploadedImage } from '../middleware/upload';
import { updateVendorProfileSchema } from '../validators';
import { ROLES } from '../constants';

const router = Router();

// Vendor protected routes (placed before /:id)
router.get('/me/profile', authenticate, authorize(ROLES.VENDOR), getMyVendorProfile);
router.put('/me/profile', authenticate, authorize(ROLES.VENDOR), validate(updateVendorProfileSchema), updateMyVendorProfile);
router.post('/me/image', authenticate, authorize(ROLES.VENDOR), imageUpload.single('image'), verifyUploadedImage, uploadVendorImage);
router.get('/me/dashboard', authenticate, authorize(ROLES.VENDOR), getVendorDashboard);

// Public marketplace vendor discovery
router.get('/', listPublicVendors);
router.get('/:id', optionalAuth, getVendorById);

export default router;
