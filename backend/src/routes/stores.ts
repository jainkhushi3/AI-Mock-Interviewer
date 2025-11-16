import express from 'express';
import { getAllStores, getStoreById } from '../controllers/storeController.js';
import { authenticateToken } from '../middleware/auth.js';
import { requireRole } from '../middleware/roleCheck.js';

const router = express.Router();

router.use(authenticateToken);
router.use(requireRole('user'));

router.get('/', getAllStores);
router.get('/:id', getStoreById);

export default router;
