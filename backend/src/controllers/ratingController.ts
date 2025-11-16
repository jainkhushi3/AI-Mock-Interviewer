import { Response } from 'express';
import { z } from 'zod';
import { query } from '../config/database.js';
import { AuthRequest } from '../middleware/auth.js';

const ratingSchema = z.object({
  storeId: z.number().int().positive(),
  rating: z.number().int().min(1).max(5),
});

export const submitRating = async (req: AuthRequest, res: Response) => {
  try {
    const validatedData = ratingSchema.parse(req.body);
    const userId = req.user!.id;

    const storeCheck = await query(
      'SELECT id FROM stores WHERE id = $1',
      [validatedData.storeId]
    );

    if (storeCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Store not found' });
    }

    const existingRating = await query(
      'SELECT id FROM ratings WHERE user_id = $1 AND store_id = $2',
      [userId, validatedData.storeId]
    );

    if (existingRating.rows.length > 0) {
      const result = await query(
        `UPDATE ratings SET rating = $1, updated_at = CURRENT_TIMESTAMP 
         WHERE user_id = $2 AND store_id = $3 
         RETURNING *`,
        [validatedData.rating, userId, validatedData.storeId]
      );

      return res.json({
        message: 'Rating updated successfully',
        rating: result.rows[0],
      });
    }

    const result = await query(
      `INSERT INTO ratings (user_id, store_id, rating) 
       VALUES ($1, $2, $3) RETURNING *`,
      [userId, validatedData.storeId, validatedData.rating]
    );

    res.status(201).json({
      message: 'Rating submitted successfully',
      rating: result.rows[0],
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    console.error('Submit rating error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getStoreRatings = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;

    const storeResult = await query(
      'SELECT id FROM stores WHERE owner_id = $1',
      [userId]
    );

    if (storeResult.rows.length === 0) {
      return res.status(404).json({ error: 'No store found for this owner' });
    }

    const storeId = storeResult.rows[0].id;

    const ratingsResult = await query(
      `SELECT r.id, r.rating, r.created_at, r.updated_at,
              u.id as user_id, u.name as user_name, u.email as user_email
       FROM ratings r
       JOIN users u ON r.user_id = u.id
       WHERE r.store_id = $1
       ORDER BY r.created_at DESC`,
      [storeId]
    );

    const avgResult = await query(
      'SELECT COALESCE(AVG(rating), 0) as average_rating FROM ratings WHERE store_id = $1',
      [storeId]
    );

    res.json({
      ratings: ratingsResult.rows,
      averageRating: parseFloat(avgResult.rows[0].average_rating).toFixed(2),
      totalRatings: ratingsResult.rows.length,
    });
  } catch (error) {
    console.error('Get store ratings error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getUserRatings = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;

    const result = await query(
      `SELECT r.id, r.rating, r.created_at, r.updated_at,
              s.id as store_id, s.name as store_name, s.address as store_address
       FROM ratings r
       JOIN stores s ON r.store_id = s.id
       WHERE r.user_id = $1
       ORDER BY r.created_at DESC`,
      [userId]
    );

    res.json({ ratings: result.rows });
  } catch (error) {
    console.error('Get user ratings error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
