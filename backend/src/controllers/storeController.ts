import { Response } from 'express';
import { query } from '../config/database.js';
import { AuthRequest } from '../middleware/auth.js';

export const getAllStores = async (req: AuthRequest, res: Response) => {
  try {
    const { name, address, sortBy = 'name', sortOrder = 'asc' } = req.query;
    const userId = req.user!.id;

    let queryText = `
      SELECT s.id, s.name, s.email, s.address, s.created_at,
             COALESCE(AVG(r.rating), 0) as average_rating,
             ur.rating as user_rating
      FROM stores s
      LEFT JOIN ratings r ON s.id = r.store_id
      LEFT JOIN ratings ur ON s.id = ur.store_id AND ur.user_id = $1
      WHERE 1=1
    `;
    const params: any[] = [userId];
    let paramCount = 1;

    if (name) {
      paramCount++;
      queryText += ` AND s.name ILIKE $${paramCount}`;
      params.push(`%${name}%`);
    }

    if (address) {
      paramCount++;
      queryText += ` AND s.address ILIKE $${paramCount}`;
      params.push(`%${address}%`);
    }

    queryText += ` GROUP BY s.id, s.name, s.email, s.address, s.created_at, ur.rating`;

    const validSortColumns = ['name', 'address', 'created_at'];
    const sortColumn = validSortColumns.includes(sortBy as string) ? sortBy : 'name';
    const order = sortOrder === 'desc' ? 'DESC' : 'ASC';
    queryText += ` ORDER BY s.${sortColumn} ${order}`;

    const result = await query(queryText, params);

    res.json({ stores: result.rows });
  } catch (error) {
    console.error('Get all stores error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getStoreById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const result = await query(
      `SELECT s.id, s.name, s.email, s.address, s.created_at,
              COALESCE(AVG(r.rating), 0) as average_rating,
              ur.rating as user_rating
       FROM stores s
       LEFT JOIN ratings r ON s.id = r.store_id
       LEFT JOIN ratings ur ON s.id = ur.store_id AND ur.user_id = $1
       WHERE s.id = $2
       GROUP BY s.id, s.name, s.email, s.address, s.created_at, ur.rating`,
      [userId, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Store not found' });
    }

    res.json({ store: result.rows[0] });
  } catch (error) {
    console.error('Get store by id error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
