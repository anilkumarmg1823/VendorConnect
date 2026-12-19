import { Router } from 'express';
import {
  compareProducts,
  createProduct,
  deleteProduct,
  getProductById,
  listMyProducts,
  listProducts,
  updateProduct,
  updateProductAvailability,
  uploadProductImage,
} from '../controllers/product.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { imageUpload, verifyUploadedImage } from '../middleware/upload';
import { createProductSchema, quickAvailabilitySchema, updateProductSchema } from '../validators';
import { ROLES } from '../constants';

const router = Router();

// Public discovery & comparison
router.get('/compare', compareProducts);
router.get('/mine', authenticate, authorize(ROLES.VENDOR), listMyProducts);
router.get('/', listProducts);
router.get('/:id', getProductById);

// Vendor CRUD
router.post('/', authenticate, authorize(ROLES.VENDOR), validate(createProductSchema), createProduct);
router.put('/:id', authenticate, authorize(ROLES.VENDOR), validate(updateProductSchema), updateProduct);
router.patch(
  '/:id/availability',
  authenticate,
  authorize(ROLES.VENDOR),
  validate(quickAvailabilitySchema),
  updateProductAvailability
);
router.post('/:id/image', authenticate, authorize(ROLES.VENDOR), imageUpload.single('image'), verifyUploadedImage, uploadProductImage);
router.delete('/:id', authenticate, authorize(ROLES.VENDOR, ROLES.ADMIN), deleteProduct);

export default router;
