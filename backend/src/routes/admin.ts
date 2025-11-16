import express from 'express';
import {
  getDashboardStats,
  createUser,
  createStore,
  getAllUsers,
  getUserById,
  getAllStores,
} from '../controllers/adminController.js';
import { authenticateToken } from '../middleware/auth.js';
import { requireRole } from '../middleware/roleCheck.js';

const router = express.Router();

router.use(authenticateToken);
router.use(requireRole('admin'));

router.get('/dashboard/stats', getDashboardStats);
router.post('/users', createUser);
router.post('/stores', createStore);
router.get('/users', getAllUsers);
router.get('/users/:id', getUserById);
router.get('/stores', getAllStores);

export default router;
