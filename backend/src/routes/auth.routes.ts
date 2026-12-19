import { Router } from 'express';
import {
  registerCustomer,
  registerVendor,
  login,
  logout,
  getMe,
  updateLanguage,
} from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { loginSchema, registerCustomerSchema, registerVendorSchema } from '../validators';

const router = Router();

router.post('/register/customer', validate(registerCustomerSchema), registerCustomer);
router.post('/register/vendor', validate(registerVendorSchema), registerVendor);
router.post('/login', validate(loginSchema), login);
router.post('/logout', logout);
router.get('/me', authenticate, getMe);
router.patch('/language', authenticate, updateLanguage);

export default router;
