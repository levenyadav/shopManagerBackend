const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const { FRONTEND_URL, RATE_LIMIT_WINDOW, RATE_LIMIT_MAX, API_VERSION } = require('./config/environment');
const { requestLogger } = require('./utils/logger');
const errorHandler = require('./middleware/errorHandler');
const { sanitizeInput, securityHeaders, requestSizeLimiter } = require('./middleware/security');
const routes = require('./routes');
const swaggerUi = require('swagger-ui-express');
const { swaggerSpec } = require('./config/swagger');

const app = express();

// Trust proxy (for production behind reverse proxy)
app.set('trust proxy', 1);

// Security middleware
app.use(helmet());
app.use(securityHeaders);
app.use(cors({
  origin: function (origin, callback) {
    const rawOrigins = (process.env.FRONTEND_URL || '').split(',');
    const allowedOrigins = rawOrigins
      .map(o => o.trim().replace(/[`' "]+/g, ''))
      .filter(Boolean);
    const serverOrigin = `http://localhost:${process.env.PORT || 5000}`;
    if (!allowedOrigins.includes(serverOrigin)) allowedOrigins.push(serverOrigin);

    console.log('Request Origin:', origin);
    console.log('Allowed Origins:', allowedOrigins);
    if (!origin) return callback(null, true);

    if (allowedOrigins.includes(origin.trim())) {
      callback(null, true);
    } else {
      console.log('Blocked by CORS:', origin);
      callback(new Error(`Origin ${origin} not allowed by CORS`));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: RATE_LIMIT_WINDOW,
  max: RATE_LIMIT_MAX,
  message: 'Too many requests from this IP, please try again later',
  standardHeaders: true,
  legacyHeaders: false
});
app.use('/api', limiter);

// Additional security
app.use(sanitizeInput);
app.use(requestSizeLimiter);
app.use(requestLogger);

// Body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Swagger docs
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/api-docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API routes
app.use(API_VERSION, routes);

// Error handler
app.use(errorHandler);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

module.exports = app;
