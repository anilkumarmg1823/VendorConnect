import { Router } from 'express';
import {
  createOffer,
  deactivateOffer,
  listActiveOffers,
  listMyOffers,
  updateOffer,
} from '../controllers/offer.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { createOfferSchema, updateOfferSchema } from '../validators';
import { ROLES } from '../constants';

const router = Router();

router.get('/', listActiveOffers);
router.get('/mine', authenticate, authorize(ROLES.VENDOR), listMyOffers);
router.post('/', authenticate, authorize(ROLES.VENDOR), validate(createOfferSchema), createOffer);
router.put('/:id', authenticate, authorize(ROLES.VENDOR, ROLES.ADMIN), validate(updateOfferSchema), updateOffer);
router.patch('/:id/deactivate', authenticate, authorize(ROLES.VENDOR, ROLES.ADMIN), deactivateOffer);

export default router;
