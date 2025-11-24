const winston = require('winston');
const path = require('path');

// Define log levels
const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
};

// Define log colors
const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'white',
};

winston.addColors(colors);

// Define log format
const format = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss:ms' }),
  winston.format.colorize({ all: true }),
  winston.format.printf(
    (info) => `${info.timestamp} ${info.level}: ${info.message}`
  )
);

// Define transports
const transports = [
  // Console transport
  new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple()
    )
  }),
];

// Add file transports in production
if (process.env.NODE_ENV === 'production') {
  transports.push(
    // Error log file
    new winston.transports.File({
      filename: path.join('logs', 'error.log'),
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
    // Combined log file
    new winston.transports.File({
      filename: path.join('logs', 'combined.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    })
  );
}

// Create the logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'debug',
  levels,
  format,
  transports,
  exitOnError: false,
});

/**
 * Request logger middleware
 */
const requestLogger = (req, res, next) => {
  const start = Date.now();
  
  // Log request
  logger.http(`${req.method} ${req.originalUrl} - ${req.ip}`);
  
  // Log response
  res.on('finish', () => {
    const duration = Date.now() - start;
    const message = `${req.method} ${req.originalUrl} - ${res.statusCode} - ${duration}ms`;
    
    if (res.statusCode >= 400) {
      logger.warn(message);
    } else {
      logger.http(message);
    }

    try {
      const PerformanceLog = require('../models/PerformanceLog');
      PerformanceLog.create({
        method: req.method,
        url: req.originalUrl,
        statusCode: res.statusCode,
        durationMs: duration,
        userId: req.user?._id,
        shopId: req.shopId,
        ip: req.ip,
        userAgent: req.get('user-agent')
      });
    } catch (_) {}
  });
  
  next();
};

/**
 * Audit logger for critical operations
 */
class AuditLogger {
  static async log(action, data) {
    const auditEntry = {
      timestamp: new Date(),
      action,
      userId: data.userId,
      shopId: data.shopId,
      resourceType: data.resourceType,
      resourceId: data.resourceId,
      changes: data.changes,
      ip: data.ip,
      userAgent: data.userAgent
    };
    
    try {
      const AuditLog = require('../models/AuditLog');
      await AuditLog.create(auditEntry);
    } catch (_) {}
    
    logger.info(`AUDIT: ${action} - User: ${data.userId} - Resource: ${data.resourceType}/${data.resourceId}`);
    
    return auditEntry;
  }
  
  static async logCreate(resource, data, req) {
    return this.log('CREATE', {
      userId: req.user?._id,
      shopId: req.shopId,
      resourceType: resource,
      resourceId: data._id,
      changes: data,
      ip: req.ip,
      userAgent: req.get('user-agent')
    });
  }
  
  static async logUpdate(resource, id, changes, req) {
    return this.log('UPDATE', {
      userId: req.user?._id,
      shopId: req.shopId,
      resourceType: resource,
      resourceId: id,
      changes,
      ip: req.ip,
      userAgent: req.get('user-agent')
    });
  }
  
  static async logDelete(resource, id, req) {
    return this.log('DELETE', {
      userId: req.user?._id,
      shopId: req.shopId,
      resourceType: resource,
      resourceId: id,
      ip: req.ip,
      userAgent: req.get('user-agent')
    });
  }
  
  static async logAccess(resource, id, req) {
    return this.log('ACCESS', {
      userId: req.user?._id,
      shopId: req.shopId,
      resourceType: resource,
      resourceId: id,
      ip: req.ip,
      userAgent: req.get('user-agent')
    });
  }
}

/**
 * Performance logger
 */
class PerformanceLogger {
  static startTimer(label) {
    return {
      label,
      start: Date.now()
    };
  }
  
  static endTimer(timer) {
    const duration = Date.now() - timer.start;
    logger.debug(`PERFORMANCE: ${timer.label} - ${duration}ms`);
    return duration;
  }
  
  static async measureAsync(label, fn) {
    const timer = this.startTimer(label);
    try {
      const result = await fn();
      this.endTimer(timer);
      return result;
    } catch (error) {
      this.endTimer(timer);
      throw error;
    }
  }
}

module.exports = {
  logger,
  requestLogger,
  AuditLogger,
  PerformanceLogger
};
