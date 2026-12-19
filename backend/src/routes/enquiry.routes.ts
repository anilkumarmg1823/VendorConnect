import { Router } from 'express';
import {
  createEnquiry,
  listMyEnquiries,
  listVendorEnquiries,
  respondToEnquiry,
  updateEnquiryStatus,
} from '../controllers/enquiry.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { createEnquirySchema, respondEnquirySchema, updateEnquiryStatusSchema } from '../validators';
import { ROLES } from '../constants';

const router = Router();

router.use(authenticate);

router.post('/', authorize(ROLES.CUSTOMER), validate(createEnquirySchema), createEnquiry);
router.get('/my', authorize(ROLES.CUSTOMER), listMyEnquiries);
router.get('/vendor', authorize(ROLES.VENDOR), listVendorEnquiries);
router.post('/:id/respond', validate(respondEnquirySchema), respondToEnquiry);
router.patch('/:id/status', validate(updateEnquiryStatusSchema), updateEnquiryStatus);

export default router;
