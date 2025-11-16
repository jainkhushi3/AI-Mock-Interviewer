import express from 'express';
import { User, UserRole } from '../models/User';
import { Store } from '../models/Store';
import { Rating } from '../models/Rating';
import { authenticate, authorize } from '../middleware/auth';

const router = express.Router();

// Admin Dashboard
router.get('/admin', authenticate, authorize(UserRole.SYSTEM_ADMIN), async (req, res) => {
  try {
    const totalUsers = await User.count();
    const totalStores = await Store.count();
    const totalRatings = await Rating.count();

    res.json({
      totalUsers,
      totalStores,
      totalRatings,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Store Owner Dashboard
router.get('/store-owner', authenticate, authorize(UserRole.STORE_OWNER), async (req, res) => {
  try {
    // For simplicity, assuming one store per owner, but in real app, link user to store
    const store = await Store.findOne(); // This should be filtered by owner
    if (!store) {
      return res.status(404).json({ message: 'Store not found' });
    }

    const ratings = await Rating.findAll({
      where: { storeId: store.id },
      include: [{ model: User, attributes: ['name', 'email'] }],
    });

    const averageRating = store.rating;

    res.json({
      store: { name: store.name, averageRating },
      ratings,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;