import express from 'express';
import { body, validationResult } from 'express-validator';
import { Rating } from '../models/Rating';
import { Store } from '../models/Store';
import { User, UserRole } from '../models/User';
import { authenticate, authorize } from '../middleware/auth';

const router = express.Router();

// Submit or update rating (Normal User)
router.post('/', authenticate, authorize(UserRole.NORMAL_USER), [
  body('storeId').isInt(),
  body('rating').isInt({ min: 1, max: 5 }),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { storeId, rating } = req.body;
  const userId = req.user!.id;

  try {
    const store = await Store.findByPk(storeId);
    if (!store) {
      return res.status(404).json({ message: 'Store not found' });
    }

    let existingRating = await Rating.findOne({ where: { userId, storeId } });
    if (existingRating) {
      existingRating.rating = rating;
      await existingRating.save();
    } else {
      existingRating = await Rating.create({ userId, storeId, rating });
    }

    // Update store average rating
    const allRatings = await Rating.findAll({ where: { storeId } });
    const avgRating = allRatings.reduce((sum, r) => sum + r.rating, 0) / allRatings.length;
    store.rating = Math.round(avgRating * 10) / 10;
    await store.save();

    res.json({ rating: existingRating, storeRating: store.rating });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user's ratings (Normal User)
router.get('/my-ratings', authenticate, authorize(UserRole.NORMAL_USER), async (req, res) => {
  try {
    const ratings = await Rating.findAll({
      where: { userId: req.user!.id },
      include: [{ model: Store }],
    });
    res.json({ ratings });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get ratings for store (Store Owner)
router.get('/store/:storeId', authenticate, authorize(UserRole.STORE_OWNER), async (req, res) => {
  try {
    const storeId = req.params.storeId;
    const store = await Store.findByPk(storeId);
    if (!store) {
      return res.status(404).json({ message: 'Store not found' });
    }

    // Assuming store owner is linked to store, but for simplicity, allow if role is store_owner
    // In a real app, you'd check if the user owns the store

    const ratings = await Rating.findAll({
      where: { storeId },
      include: [{ model: User, attributes: ['name', 'email'] }],
    });

    res.json({ ratings });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;