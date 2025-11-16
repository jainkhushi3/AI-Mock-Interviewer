import express from 'express';
import { submitRating, getStoreRatings, getUserRatings } from '../controllers/ratingController.js';
import { authenticateToken } from '../middleware/auth.js';
import { requireRole } from '../middleware/roleCheck.js';

const router = express.Router();

router.use(authenticateToken);

router.post('/', requireRole('user'), submitRating);
router.get('/user', requireRole('user'), getUserRatings);
router.get('/store', requireRole('store_owner'), getStoreRatings);

export default router;
