# Simplified Boutique Manager - Project Structure

```
boutique-manager/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.js      # MongoDB connection
│   │   │   ├── environment.js   # Environment variables
│   │   │   └── constants.js     # App constants
│   │   ├── models/
│   │   │   ├── Shop.js          # Shop/Tenant model
│   │   │   ├── User.js          # User/Staff model
│   │   │   ├── Customer.js      # Customer model
│   │   │   ├── Product.js       # Unified inventory/products
│   │   │   ├── Order.js         # Orders model
│   │   │   └── Payment.js       # Payments model
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── customerController.js
│   │   │   ├── productController.js
│   │   │   ├── orderController.js
│   │   │   └── reportController.js
│   │   ├── services/
│   │   │   ├── authService.js       # Authentication logic
│   │   │   ├── notificationService.js # WhatsApp/SMS
│   │   │   └── reportService.js     # Analytics/Reports
│   │   ├── middleware/
│   │   │   ├── auth.js             # JWT validation
│   │   │   ├── shopContext.js      # Shop isolation
│   │   │   └── errorHandler.js     # Global error handling
│   │   ├── routes/
│   │   │   └── index.js            # All routes
│   │   ├── utils/
│   │   │   ├── validators.js       # Input validation
│   │   │   └── helpers.js          # Utility functions
│   │   └── app.js                  # Express app setup
│   ├── tests/
│   ├── package.json
│   └── server.js                   # Server entry point
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/            # Shared components
│   │   │   ├── forms/             # Form components
│   │   │   └── layout/            # Layout components
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Customers.jsx
│   │   │   ├── Orders.jsx
│   │   │   ├── Inventory.jsx
│   │   │   └── Settings.jsx
│   │   ├── services/
│   │   │   └── api.js             # API client
│   │   ├── hooks/
│   │   │   ├── useAuth.js
│   │   │   └── useApi.js
│   │   ├── utils/
│   │   ├── styles/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
├── docs/
│   ├── API.md
│   ├── SETUP.md
│   └── DEPLOYMENT.md
├── scripts/
│   └── seed.js                    # Database seeding
├── docker-compose.yml
├── .env.example
└── README.md
```

## Key Simplifications

1. **Reduced from 40+ files to ~25 core files**
2. **Single Product model** instead of separate Inventory/ReadyMade
3. **Combined services** (notification handles WhatsApp/SMS)
4. **Single route file** with modular organization
5. **No Redis dependency** - using MongoDB for everything
6. **Simplified auth** - JWT only, no Firebase
7. **5 main pages** instead of 10+
8. **No PWA complexity** initially