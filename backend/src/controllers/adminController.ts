import { Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query } from '../config/database.js';
import { AuthRequest } from '../middleware/auth.js';

const createUserSchema = z.object({
  name: z.string().min(20).max(60),
  email: z.string().email(),
  password: z.string()
    .min(8).max(16)
    .regex(/[A-Z]/)
    .regex(/[!@#$%^&*(),.?":{}|<>]/),
  address: z.string().max(400),
  role: z.enum(['admin', 'user', 'store_owner']),
});

const createStoreSchema = z.object({
  name: z.string().min(20).max(60),
  email: z.string().email(),
  address: z.string().max(400),
  ownerEmail: z.string().email(),
});

export const getDashboardStats = async (req: AuthRequest, res: Response) => {
  try {
    const usersCount = await query('SELECT COUNT(*) FROM users');
    const storesCount = await query('SELECT COUNT(*) FROM stores');
    const ratingsCount = await query('SELECT COUNT(*) FROM ratings');

    res.json({
      totalUsers: parseInt(usersCount.rows[0].count),
      totalStores: parseInt(storesCount.rows[0].count),
      totalRatings: parseInt(ratingsCount.rows[0].count),
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const createUser = async (req: AuthRequest, res: Response) => {
  try {
    const validatedData = createUserSchema.parse(req.body);

    const existingUser = await query(
      'SELECT * FROM users WHERE email = $1',
      [validatedData.email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(validatedData.password, 10);

    const result = await query(
      `INSERT INTO users (name, email, password_hash, address, role) 
       VALUES ($1, $2, $3, $4, $5) RETURNING id, name, email, address, role, created_at`,
      [validatedData.name, validatedData.email, hashedPassword, validatedData.address, validatedData.role]
    );

    res.status(201).json({
      message: 'User created successfully',
      user: result.rows[0],
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    console.error('Create user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const createStore = async (req: AuthRequest, res: Response) => {
  try {
    const validatedData = createStoreSchema.parse(req.body);

    const ownerResult = await query(
      'SELECT id, role FROM users WHERE email = $1',
      [validatedData.ownerEmail]
    );

    if (ownerResult.rows.length === 0) {
      return res.status(404).json({ error: 'Store owner not found with this email' });
    }

    const owner = ownerResult.rows[0];
    if (owner.role !== 'store_owner') {
      return res.status(400).json({ error: 'User must have store_owner role' });
    }

    const existingStore = await query(
      'SELECT * FROM stores WHERE email = $1',
      [validatedData.email]
    );

    if (existingStore.rows.length > 0) {
      return res.status(400).json({ error: 'Store email already registered' });
    }

    const result = await query(
      `INSERT INTO stores (name, email, address, owner_id) 
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [validatedData.name, validatedData.email, validatedData.address, owner.id]
    );

    res.status(201).json({
      message: 'Store created successfully',
      store: result.rows[0],
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    console.error('Create store error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getAllUsers = async (req: AuthRequest, res: Response) => {
  try {
    const { name, email, address, role, sortBy = 'name', sortOrder = 'asc' } = req.query;

    let queryText = `
      SELECT u.id, u.name, u.email, u.address, u.role, u.created_at,
             COALESCE(AVG(r.rating), 0) as average_rating
      FROM users u
      LEFT JOIN stores s ON u.id = s.owner_id
      LEFT JOIN ratings r ON s.id = r.store_id
      WHERE 1=1
    `;
    const params: any[] = [];
    let paramCount = 0;

    if (name) {
      paramCount++;
      queryText += ` AND u.name ILIKE $${paramCount}`;
      params.push(`%${name}%`);
    }

    if (email) {
      paramCount++;
      queryText += ` AND u.email ILIKE $${paramCount}`;
      params.push(`%${email}%`);
    }

    if (address) {
      paramCount++;
      queryText += ` AND u.address ILIKE $${paramCount}`;
      params.push(`%${address}%`);
    }

    if (role) {
      paramCount++;
      queryText += ` AND u.role = $${paramCount}`;
      params.push(role);
    }

    queryText += ` GROUP BY u.id, u.name, u.email, u.address, u.role, u.created_at`;

    const validSortColumns = ['name', 'email', 'address', 'role', 'created_at'];
    const sortColumn = validSortColumns.includes(sortBy as string) ? sortBy : 'name';
    const order = sortOrder === 'desc' ? 'DESC' : 'ASC';
    queryText += ` ORDER BY u.${sortColumn} ${order}`;

    const result = await query(queryText, params);

    res.json({ users: result.rows });
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getUserById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT u.id, u.name, u.email, u.address, u.role, u.created_at,
              COALESCE(AVG(r.rating), 0) as average_rating
       FROM users u
       LEFT JOIN stores s ON u.id = s.owner_id
       LEFT JOIN ratings r ON s.id = r.store_id
       WHERE u.id = $1
       GROUP BY u.id`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user: result.rows[0] });
  } catch (error) {
    console.error('Get user by id error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getAllStores = async (req: AuthRequest, res: Response) => {
  try {
    const { name, email, address, sortBy = 'name', sortOrder = 'asc' } = req.query;

    let queryText = `
      SELECT s.id, s.name, s.email, s.address, s.owner_id, s.created_at,
             COALESCE(AVG(r.rating), 0) as average_rating
      FROM stores s
      LEFT JOIN ratings r ON s.id = r.store_id
      WHERE 1=1
    `;
    const params: any[] = [];
    let paramCount = 0;

    if (name) {
      paramCount++;
      queryText += ` AND s.name ILIKE $${paramCount}`;
      params.push(`%${name}%`);
    }

    if (email) {
      paramCount++;
      queryText += ` AND s.email ILIKE $${paramCount}`;
      params.push(`%${email}%`);
    }

    if (address) {
      paramCount++;
      queryText += ` AND s.address ILIKE $${paramCount}`;
      params.push(`%${address}%`);
    }

    queryText += ` GROUP BY s.id, s.name, s.email, s.address, s.owner_id, s.created_at`;

    const validSortColumns = ['name', 'email', 'address', 'created_at'];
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
