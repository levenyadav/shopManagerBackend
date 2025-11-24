const mongoose = require('mongoose');

/**
 * MongoDB Transaction Manager
 * Handles database transactions for atomic operations
 */
class TransactionManager {
  /**
   * Execute operations within a transaction (or without if not supported)
   * @param {Function} callback - Async function containing database operations
   * @returns {Promise} Result of the transaction
   */
  static async runTransaction(callback) {
    try {
      const session = await mongoose.startSession();
      session.startTransaction();

      try {
        const result = await callback(session);
        await session.commitTransaction();
        return result;
      } catch (error) {
        await session.abortTransaction();
        throw error;
      } finally {
        session.endSession();
      }
    } catch (error) {
      // If transactions are not supported (standalone MongoDB), run without session
      if (error.code === 20 || error.codeName === 'IllegalOperation') {
        console.warn('Transactions not supported, running without session');
        return await callback(null);
      }
      throw error;
    }
  }

  /**
   * Execute operations with retry logic
   * @param {Function} callback - Async function containing database operations
   * @param {Number} maxRetries - Maximum number of retry attempts
   * @returns {Promise} Result of the transaction
   */
  static async runTransactionWithRetry(callback, maxRetries = 3) {
    let lastError;
    
    for (let i = 0; i < maxRetries; i++) {
      try {
        return await this.runTransaction(callback);
      } catch (error) {
        lastError = error;
        
        // Check if error is retryable
        if (!this.isRetryableError(error)) {
          throw error;
        }
        
        // Wait before retry (exponential backoff)
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, i) * 100));
      }
    }
    
    throw lastError;
  }

  /**
   * Check if error is retryable
   * @param {Error} error - The error to check
   * @returns {Boolean} Whether the error is retryable
   */
  static isRetryableError(error) {
    // MongoDB transient transaction errors
    const retryableCodes = [
      'UnknownTransactionCommitResult',
      'TransientTransactionError',
      'WriteConcernFailed'
    ];
    
    return error.hasErrorLabel && 
           retryableCodes.some(code => error.hasErrorLabel(code));
  }
}

/**
 * Database connection options with optimizations
 */
const connectionOptions = {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  maxPoolSize: 10, // Connection pool size
  minPoolSize: 2,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
  family: 4 // Use IPv4
};

/**
 * Enhanced database connection with retry logic
 */
const connectWithRetry = async (uri, maxRetries = 5) => {
  let lastError;
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      const conn = await mongoose.connect(uri, connectionOptions);
      
      console.log(`MongoDB Connected: ${conn.connection.host}`);
      
      // Set up connection event handlers
      mongoose.connection.on('error', (err) => {
        console.error(`MongoDB connection error: ${err}`);
      });
      
      mongoose.connection.on('disconnected', () => {
        console.warn('MongoDB disconnected. Attempting to reconnect...');
      });
      
      mongoose.connection.on('reconnected', () => {
        console.log('MongoDB reconnected successfully');
      });
      
      return conn;
    } catch (error) {
      lastError = error;
      console.error(`MongoDB connection attempt ${i + 1} failed:`, error.message);
      
      if (i < maxRetries - 1) {
        const delay = Math.min(Math.pow(2, i) * 1000, 10000);
        console.log(`Retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  
  throw lastError;
};

module.exports = {
  TransactionManager,
  connectWithRetry,
  connectionOptions
};