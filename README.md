# Store Rating System

A full-stack web application for rating stores with role-based access control.

## Features

- **User Authentication**: Login and signup with role-based access
- **Roles**: System Administrator, Normal User, Store Owner
- **Store Management**: Add, view, and manage stores
- **Rating System**: Users can rate stores 1-5 stars
- **Dashboards**: Role-specific dashboards with relevant information
- **Search and Filtering**: Search stores by name and address

## Tech Stack

- **Backend**: Node.js, Express.js, TypeScript, PostgreSQL, Sequelize
- **Frontend**: React, TypeScript, Tailwind CSS, React Router
- **Authentication**: JWT tokens
- **Database**: PostgreSQL

## Setup Instructions

### Prerequisites

- Node.js 18+
- PostgreSQL
- npm or yarn

### Database Setup

1. Create a PostgreSQL database named `store_ratings_db`
2. Update the `.env` file in the backend directory with your database credentials

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables in `.env`:
   ```
   NODE_ENV=development
   PORT=5000
   JWT_SECRET=your_jwt_secret_here
   DATABASE_URL=postgresql://username:password@localhost:5432/store_ratings_db
   ```

4. Run database migrations:
   ```bash
   npx sequelize-cli db:migrate
   ```

5. Build and run the backend:
   ```bash
   npm run build
   npm start
   ```

### Frontend Setup

1. In the root directory, install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

3. Open http://localhost:5173 in your browser

### Initial Data Setup

After setting up the backend, you can create initial users and stores using the API endpoints or by directly inserting into the database.

Example API calls:
```bash
# Create admin user
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"name":"System Administrator","email":"admin@store.com","address":"123 Admin St","password":"AdminPass1!"}'

# Create normal user
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"name":"John Doe","email":"user@store.com","address":"456 User Ave","password":"UserPass1!"}'

# Create store owner
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane Smith","email":"owner@store.com","address":"789 Owner Blvd","password":"OwnerPass1!"}'
```

## API Endpoints

### Authentication
- `POST /api/auth/signup` - User registration
- `POST /api/auth/login` - User login
- `PUT /api/auth/change-password` - Change password

### Users (Admin only)
- `GET /api/users` - Get all users
- `POST /api/users` - Create user
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

### Stores
- `GET /api/stores` - Get all stores
- `GET /api/stores/with-ratings` - Get stores with user ratings
- `POST /api/stores` - Create store (Admin)
- `GET /api/stores/:id` - Get store by ID
- `PUT /api/stores/:id` - Update store (Admin)
- `DELETE /api/stores/:id` - Delete store (Admin)

### Ratings
- `POST /api/ratings` - Submit/update rating
- `GET /api/ratings/my-ratings` - Get user's ratings
- `GET /api/ratings/store/:storeId` - Get ratings for store (Store Owner)

### Dashboards
- `GET /api/dashboard/admin` - Admin dashboard data
- `GET /api/dashboard/store-owner` - Store owner dashboard data

## Database Schema

### Users
- id (Primary Key)
- name (20-60 characters)
- email (Unique)
- password (Hashed, 8-16 chars with uppercase and special char)
- address (Max 400 chars)
- role (system_admin, normal_user, store_owner)

### Stores
- id (Primary Key)
- name
- email (Unique)
- address (Max 400 chars)
- rating (Decimal 0-5)

### Ratings
- id (Primary Key)
- userId (Foreign Key to Users)
- storeId (Foreign Key to Stores)
- rating (1-5)
- Unique constraint on (userId, storeId)

## Usage

1. **Signup/Login**: Create an account or login
2. **Admin**: Manage users and stores, view statistics
3. **Normal User**: View stores, search, submit ratings
4. **Store Owner**: View ratings for their store, see average rating

## Validation Rules

- Name: 20-60 characters
- Address: Max 400 characters
- Password: 8-16 characters, must include uppercase and special character
- Email: Standard email format
- Rating: 1-5 stars

## Security

- Passwords hashed with bcrypt
- JWT tokens for authentication
- Role-based access control
- Input validation and sanitization
- CORS enabled
- Rate limiting

## Development

- Run linting: `npm run lint`
- Build for production: `npm run build`
- Start development server: `npm run dev`