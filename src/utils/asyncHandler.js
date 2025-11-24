/**
 * Async Handler Wrapper
 * Catches errors in async route handlers and passes them to error middleware
 */

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

/**
 * Try-Catch wrapper for async functions
 * Returns [error, data] tuple
 */
const asyncWrapper = async (promise) => {
  try {
    const data = await promise;
    return [null, data];
  } catch (error) {
    return [error, null];
  }
};

/**
 * Retry wrapper for async operations
 */
const withRetry = async (fn, options = {}) => {
  const {
    maxAttempts = 3,
    delay = 1000,
    backoff = 2,
    shouldRetry = () => true
  } = options;

  let lastError;
  
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      if (attempt === maxAttempts || !shouldRetry(error)) {
        throw error;
      }
      
      const waitTime = delay * Math.pow(backoff, attempt - 1);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
  }
  
  throw lastError;
};

/**
 * Timeout wrapper for async operations
 */
const withTimeout = async (promise, timeoutMs = 5000, errorMessage = 'Operation timed out') => {
  const timeout = new Promise((_, reject) =>
    setTimeout(() => reject(new Error(errorMessage)), timeoutMs)
  );
  
  return Promise.race([promise, timeout]);
};

/**
 * Parallel execution with error handling
 */
const asyncParallel = async (tasks, options = {}) => {
  const { stopOnError = false } = options;
  
  if (stopOnError) {
    return Promise.all(tasks);
  }
  
  const results = await Promise.allSettled(tasks);
  
  const errors = results
    .filter(result => result.status === 'rejected')
    .map(result => result.reason);
  
  const values = results
    .filter(result => result.status === 'fulfilled')
    .map(result => result.value);
  
  return { values, errors };
};

/**
 * Sequential execution with error handling
 */
const asyncSequential = async (tasks) => {
  const results = [];
  
  for (const task of tasks) {
    try {
      const result = await task();
      results.push({ success: true, data: result });
    } catch (error) {
      results.push({ success: false, error });
    }
  }
  
  return results;
};

module.exports = {
  asyncHandler,
  asyncWrapper,
  withRetry,
  withTimeout,
  asyncParallel,
  asyncSequential
};