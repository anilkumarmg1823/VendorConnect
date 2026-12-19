import { Router } from 'express';
import {
  getAdminDashboard,
  listAllUsers,
  listAllVendors,
  monitorMarketplace,
  toggleUserStatus,
  updateVendorApproval,
} from '../controllers/admin.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { toggleUserStatusSchema, vendorApprovalSchema } from '../validators';
import { ROLES } from '../constants';

const router = Router();

router.use(authenticate, authorize(ROLES.ADMIN));

router.get('/dashboard', getAdminDashboard);
router.get('/users', listAllUsers);
router.patch('/users/:id/status', validate(toggleUserStatusSchema), toggleUserStatus);
router.get('/vendors', listAllVendors);
router.patch('/vendors/:id/approval', validate(vendorApprovalSchema), updateVendorApproval);
router.get('/monitor', monitorMarketplace);

export default router;
