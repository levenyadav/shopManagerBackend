/**
 * Custom Error Classes for Better Error Handling
 */

class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

class ValidationError extends AppError {
  constructor(message, fields = []) {
    super(message, 400);
    this.name = 'ValidationError';
    this.fields = fields;
  }
}

class AuthenticationError extends AppError {
  constructor(message = 'Authentication failed') {
    super(message, 401);
    this.name = 'AuthenticationError';
  }
}

class AuthorizationError extends AppError {
  constructor(message = 'Insufficient permissions') {
    super(message, 403);
    this.name = 'AuthorizationError';
  }
}

class NotFoundError extends AppError {
  constructor(resource = 'Resource') {
    super(`${resource} not found`, 404);
    this.name = 'NotFoundError';
  }
}

class ConflictError extends AppError {
  constructor(message = 'Resource conflict') {
    super(message, 409);
    this.name = 'ConflictError';
  }
}

class RateLimitError extends AppError {
  constructor(message = 'Too many requests') {
    super(message, 429);
    this.name = 'RateLimitError';
  }
}

class DatabaseError extends AppError {
  constructor(message = 'Database operation failed', originalError = null) {
    super(message, 500);
    this.name = 'DatabaseError';
    this.originalError = originalError;
  }
}

class TransactionError extends DatabaseError {
  constructor(message = 'Transaction failed', rollbackInfo = null) {
    super(message);
    this.name = 'TransactionError';
    this.rollbackInfo = rollbackInfo;
  }
}

class BusinessLogicError extends AppError {
  constructor(message, statusCode = 400) {
    super(message, statusCode);
    this.name = 'BusinessLogicError';
  }
}

class InsufficientStockError extends BusinessLogicError {
  constructor(productName, available, requested) {
    super(`Insufficient stock for ${productName}. Available: ${available}, Requested: ${requested}`);
    this.name = 'InsufficientStockError';
    this.productName = productName;
    this.available = available;
    this.requested = requested;
  }
}

/**
 * Error handler factory
 */
const createError = {
  validation: (message, fields) => new ValidationError(message, fields),
  authentication: (message) => new AuthenticationError(message),
  authorization: (message) => new AuthorizationError(message),
  notFound: (resource) => new NotFoundError(resource),
  conflict: (message) => new ConflictError(message),
  rateLimit: (message) => new RateLimitError(message),
  database: (message, error) => new DatabaseError(message, error),
  transaction: (message, rollbackInfo) => new TransactionError(message, rollbackInfo),
  business: (message, statusCode) => new BusinessLogicError(message, statusCode),
  insufficientStock: (productName, available, requested) => 
    new InsufficientStockError(productName, available, requested)
};

module.exports = {
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  DatabaseError,
  TransactionError,
  BusinessLogicError,
  InsufficientStockError,
  createError
};