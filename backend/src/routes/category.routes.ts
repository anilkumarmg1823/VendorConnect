import { Router } from 'express';
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '../controllers/category.controller';
import { authenticate, authorize, optionalAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { createCategorySchema, updateCategorySchema } from '../validators';
import { ROLES } from '../constants';

const router = Router();

router.get('/', optionalAuth, listCategories);
router.post('/', authenticate, authorize(ROLES.ADMIN), validate(createCategorySchema), createCategory);
router.put('/:id', authenticate, authorize(ROLES.ADMIN), validate(updateCategorySchema), updateCategory);
router.delete('/:id', authenticate, authorize(ROLES.ADMIN), deleteCategory);

export default router;
