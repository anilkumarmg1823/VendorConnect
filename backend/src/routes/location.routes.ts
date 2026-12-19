import { Router } from 'express';
import { findNearbyVendors, listCities } from '../controllers/location.controller';

const router = Router();

router.get('/nearby', findNearbyVendors);
router.get('/cities', listCities);

export default router;
