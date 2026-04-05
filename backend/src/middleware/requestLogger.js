/**
 * Request Logging Middleware
 * Logs HTTP requests with timing information
 */
import logger from '../utils/logger.js';

/**
 * Log incoming requests and response time
 */
export const requestLogger = (req, res, next) => {
  const startTime = Date.now();

  // Log request
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const statusSymbol = res.statusCode >= 400 ? '⚠️' : '✓';

    console.log(
      `${statusSymbol} ${req.method} ${req.originalUrl} - ${res.statusCode} [${duration}ms]`
    );
  });

  next();
};

export default requestLogger;
