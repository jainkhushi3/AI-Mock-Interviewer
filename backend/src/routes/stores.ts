import express from 'express';
import { body, validationResult } from 'express-validator';
import { Store } from '../models/Store';
import { Rating } from '../models/Rating';
import { User, UserRole } from '../models/User';
import { authenticate, authorize } from '../middleware/auth';
import { Op } from 'sequelize';

const router = express.Router();

// Get all stores (Admin and Normal User)
router.get('/', authenticate, async (req, res) => {
  try {
    const { page = 1, limit = 10, name, address } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    const where: any = {};
    if (name) where.name = { [Op.iLike]: `%${name}%` };
    if (address) where.address = { [Op.iLike]: `%${address}%` };

    const stores = await Store.findAndCountAll({
      where,
      limit: Number(limit),
      offset,
      order: [['name', 'ASC']],
    });

    res.json({
      stores: stores.rows,
      total: stores.count,
      page: Number(page),
      totalPages: Math.ceil(stores.count / Number(limit)),
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get stores with user ratings (Normal User)
router.get('/with-ratings', authenticate, async (req, res) => {
  try {
    const userId = req.user!.id;
    const stores = await Store.findAll({
      include: [{
        model: Rating,
        where: { userId },
        required: false,
      }],
      order: [['name', 'ASC']],
    });

    const storesWithRatings = stores.map(store => ({
      ...store.toJSON(),
      userRating: store.Ratings?.[0]?.rating || null,
    }));

    res.json({ stores: storesWithRatings });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create store (Admin only)
router.post('/', authenticate, authorize(UserRole.SYSTEM_ADMIN), [
  body('name').exists(),
  body('email').isEmail(),
  body('address').isLength({ max: 400 }),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { name, email, address } = req.body;

  try {
    const existingStore = await Store.findOne({ where: { email } });
    if (existingStore) {
      return res.status(400).json({ message: 'Store already exists' });
    }

    const store = await Store.create({ name, email, address, rating: 0 });
    res.status(201).json({ store });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get store by ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const store = await Store.findByPk(req.params.id);
    if (!store) {
      return res.status(404).json({ message: 'Store not found' });
    }
    res.json({ store });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Update store (Admin only)
router.put('/:id', authenticate, authorize(UserRole.SYSTEM_ADMIN), [
  body('name').optional().exists(),
  body('email').optional().isEmail(),
  body('address').optional().isLength({ max: 400 }),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const store = await Store.findByPk(req.params.id);
    if (!store) {
      return res.status(404).json({ message: 'Store not found' });
    }

    const { name, email, address } = req.body;
    if (name) store.name = name;
    if (email) store.email = email;
    if (address) store.address = address;

    await store.save();
    res.json({ store });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete store (Admin only)
router.delete('/:id', authenticate, authorize(UserRole.SYSTEM_ADMIN), async (req, res) => {
  try {
    const store = await Store.findByPk(req.params.id);
    if (!store) {
      return res.status(404).json({ message: 'Store not found' });
    }

    await store.destroy();
    res.json({ message: 'Store deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;