# Boutique Manager Backend - Production Ready

## ✅ Backend Features Completed

### Core Features
- ✅ **Complete Authentication System**
  - JWT-based authentication with refresh tokens
  - Role-based access control (Owner, Manager, Staff)
  - Granular permissions system
  - Password change functionality

- ✅ **Full CRUD Operations**
  - Customers management with measurements
  - Products/Inventory with stock tracking
  - Orders with lifecycle management
  - Payments with receipt generation

- ✅ **Security Implementation**
  - Input sanitization (XSS, MongoDB injection prevention)
  - Rate limiting per IP
  - CORS configuration
  - Security headers (Helmet)
  - Request size limiting
  - Password hashing with bcrypt

- ✅ **Data Validation**
  - Comprehensive Joi validation schemas
  - Indian phone number validation
  - Custom error messages
  - Request body validation middleware

- ✅ **Multi-tenancy**
  - Shop-based data isolation
  - Automatic tenant filtering
  - Shop context middleware

## 🚀 Quick Start

### Prerequisites
- Node.js 16+
- MongoDB 4.4+
- npm or yarn

### Installation

1. **Install dependencies:**
```bash
cd backend
npm install
```

2. **Set up environment variables:**
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. **Start MongoDB:**
```bash
# If using local MongoDB
mongod

# Or use MongoDB Atlas connection string in .env
```

4. **Seed the database (optional):**
```bash
npm run seed
```

5. **Start the server:**
```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

The server will run on `http://localhost:5000`

## 📝 API Documentation

### Base URL
```
http://localhost:5000/api/v1
```

### Authentication Endpoints

#### Register Shop
```http
POST /auth/register
Content-Type: application/json

{
  "shopName": "Fashion Boutique",
  "ownerName": "John Doe",
  "phone": "9876543210",
  "email": "john@boutique.com",
  "password": "securePassword123",
  "address": {
    "street": "123 Main St",
    "city": "Mumbai",
    "state": "Maharashtra",
    "pincode": "400001"
  }
}
```

#### Login
```http
POST /auth/login
Content-Type: application/json

{
  "phone": "9876543210",
  "password": "securePassword123"
}
```

### Customer Endpoints

#### Get Customers (with pagination)
```http
GET /customers?page=1&limit=20&search=priya&sortBy=createdAt:desc
Authorization: Bearer {token}
```

#### Create Customer
```http
POST /customers
Authorization: Bearer {token}
Content-Type: application/json

{
  "name": "Priya Sharma",
  "phone": "9876543211",
  "email": "priya@example.com",
  "measurements": {
    "suit": {
      "chest": 36,
      "waist": 32
    }
  }
}
```

### Product Endpoints

#### Get Products
```http
GET /products?type=fabric&lowStock=true
Authorization: Bearer {token}
```

#### Update Stock
```http
PUT /products/{id}/stock
Authorization: Bearer {token}
Content-Type: application/json

{
  "quantity": 50,
  "type": "add",
  "notes": "New stock received"
}
```

### Order Endpoints

#### Create Order
```http
POST /orders
Authorization: Bearer {token}
Content-Type: application/json

{
  "customerId": "65abc123...",
  "items": [{
    "type": "custom",
    "name": "Designer Suit",
    "quantity": 1,
    "price": 2500,
    "measurements": {}
  }],
  "totalAmount": 2500,
  "deliveryDate": "2024-02-01",
  "priority": "normal"
}
```

#### Update Order Status
```http
PUT /orders/{id}/status
Authorization: Bearer {token}
Content-Type: application/json

{
  "status": "ready",
  "notes": "Ready for fitting"
}
```

### Payment Endpoints

#### Record Payment
```http
POST /payments
Authorization: Bearer {token}
Content-Type: application/json

{
  "orderId": "65abc456...",
  "amount": 1000,
  "type": "advance",
  "method": "cash"
}
```

## 🔐 Security Features

1. **Authentication & Authorization**
   - JWT tokens with 30-day expiry
   - Refresh token support
   - Role-based access (Owner, Manager, Staff)
   - Permission-based route protection

2. **Data Security**
   - MongoDB injection prevention
   - XSS protection
   - SQL injection prevention
   - Input sanitization
   - Password hashing (bcrypt)

3. **API Security**
   - Rate limiting (100 requests per 15 minutes)
   - CORS configuration
   - Helmet security headers
   - Request size limiting (10MB)

4. **Multi-tenancy**
   - Automatic shop context filtering
   - Data isolation per shop
   - Tenant validation middleware

## 📊 Database Schema

### Collections
- **Shops**: Multi-tenant shop management
- **Users**: Staff and owner accounts
- **Customers**: Customer profiles with measurements
- **Products**: Unified inventory (fabrics, readymade, materials)
- **Orders**: Order lifecycle management
- **Payments**: Payment tracking

## 🧪 Testing

### Run Tests
```bash
npm test
```

### Test with cURL

**Login:**
```bash
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"phone":"9876543210","password":"demo123"}'
```

**Get Customers:**
```bash
curl http://localhost:5000/api/v1/customers \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## 📁 Project Structure

```
backend/
├── src/
│   ├── config/           # Configuration files
│   ├── controllers/      # Business logic
│   ├── middleware/       # Custom middleware
│   ├── models/          # Database models
│   ├── routes/          # API routes
│   ├── services/        # Service layer
│   ├── utils/           # Utility functions
│   └── app.js          # Express app setup
├── server.js           # Entry point
└── package.json
```

## 🚦 Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request (validation error)
- `401` - Unauthorized
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `429` - Too Many Requests
- `500` - Internal Server Error

## 🔧 Environment Variables

```env
# Server
NODE_ENV=development
PORT=5000

# Database
MONGODB_URI=mongodb://localhost:27017/boutique_manager

# JWT
JWT_SECRET=your-super-secret-key
JWT_EXPIRE=30d

# CORS
FRONTEND_URL=http://localhost:5173

# Rate Limiting
RATE_LIMIT_WINDOW=900000
RATE_LIMIT_MAX=100
```

## 📈 Performance

- Optimized database queries with indexing
- Pagination for large datasets
- Lean queries for read operations
- Connection pooling
- Response caching headers

## 🛠️ Maintenance

### Database Backup
```bash
mongodump --db boutique_manager --out ./backup
```

### Database Restore
```bash
mongorestore --db boutique_manager ./backup/boutique_manager
```

## 📝 License

MIT
