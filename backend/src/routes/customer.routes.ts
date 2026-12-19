import { Router } from 'express';
import {
  getCustomerDashboard,
  getCustomerProfile,
  updateCustomerProfile,
} from '../controllers/customer.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { updateProfileSchema } from '../validators';
import { ROLES } from '../constants';

const router = Router();

router.use(authenticate, authorize(ROLES.CUSTOMER, ROLES.ADMIN));

router.get('/profile', getCustomerProfile);
router.put('/profile', validate(updateProfileSchema), updateCustomerProfile);
router.get('/dashboard', getCustomerDashboard);

export default router;
