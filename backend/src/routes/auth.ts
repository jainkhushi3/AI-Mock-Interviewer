import express from 'express';
import { signup, login, updatePassword, getProfile } from '../controllers/authController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.post('/signup', signup);
router.post('/login', login);
router.put('/update-password', authenticateToken, updatePassword);
router.get('/profile', authenticateToken, getProfile);

export default router;
