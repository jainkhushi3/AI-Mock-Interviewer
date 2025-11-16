export interface User {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  address: string;
  role: 'admin' | 'user' | 'store_owner';
  created_at: Date;
}

export interface Store {
  id: number;
  name: string;
  email: string;
  address: string;
  owner_id: number;
  created_at: Date;
  average_rating?: number;
}

export interface Rating {
  id: number;
  user_id: number;
  store_id: number;
  rating: number;
  created_at: Date;
  updated_at: Date;
}

export interface AuthRequest extends Request {
  user?: {
    id: number;
    email: string;
    role: string;
  };
}
