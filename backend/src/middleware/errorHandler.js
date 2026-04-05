/**
 * Global Error Handler Middleware
 * Provides consistent error responses across the application
 */
import { HTTP_STATUS } from '../config/constants.js';
import { ApiError } from '../utils/errors.js';
import logger from '../utils/logger.js';
import config from '../config/index.js';

/**
 * Map database error codes to API errors
 */
const DATABASE_ERROR_MAP = {
  'ER_DUP_ENTRY': { status: HTTP_STATUS.CONFLICT, message: 'Duplicate entry exists' },
  'ER_NO_REFERENCED_ROW_2': { status: HTTP_STATUS.BAD_REQUEST, message: 'Referenced resource does not exist' },
  'ER_NO_REFERENCED_ROW': { status: HTTP_STATUS.BAD_REQUEST, message: 'Referenced resource does not exist' },
  'ER_ROW_IS_REFERENCED_2': { status: HTTP_STATUS.CONFLICT, message: 'Cannot delete resource with existing references' },
  'ER_DATA_TOO_LONG': { status: HTTP_STATUS.BAD_REQUEST, message: 'Data exceeds maximum allowed length' },
  'ER_TRUNCATED_WRONG_VALUE': { status: HTTP_STATUS.BAD_REQUEST, message: 'Invalid data format' },
  'ER_BAD_NULL_ERROR': { status: HTTP_STATUS.BAD_REQUEST, message: 'Required field cannot be null' },
  'ECONNREFUSED': { status: HTTP_STATUS.SERVICE_UNAVAILABLE, message: 'Database connection failed' },
};

/**
 * Determine error status code and message
 */
const getErrorResponse = (err) => {
  // Already an API error with proper status
  if (err instanceof ApiError || err.statusCode) {
    // For validation errors, create a more user-friendly message
    let message = err.message || 'An error occurred';

    if (err.errors && Array.isArray(err.errors) && err.errors.length > 0) {
      // Get the first error message for a more specific user message
      const firstError = err.errors[0];
      message = firstError.message || message;
    }

    return {
      statusCode: err.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR,
      message,
      errors: err.errors || null,
    };
  }

  // Database error
  if (err.code && DATABASE_ERROR_MAP[err.code]) {
    const mapping = DATABASE_ERROR_MAP[err.code];
    return {
      statusCode: mapping.status,
      message: mapping.message,
      errors: null,
    };
  }

  // Express-validator error
  if (err.name === 'ValidationError' || err.array) {
    return {
      statusCode: HTTP_STATUS.BAD_REQUEST,
      message: 'Validation failed',
      errors: err.errors || null,
    };
  }

  // JSON parse error
  if (err instanceof SyntaxError && err.status === 400) {
    return {
      statusCode: HTTP_STATUS.BAD_REQUEST,
      message: 'Invalid JSON in request body',
      errors: null,
    };
  }

  // Default to internal server error
  return {
    statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
    message: 'Internal server error',
    errors: null,
  };
};

/**
 * Centralized error handler middleware
 * Catches all errors and returns consistent JSON responses
 */
export const errorHandler = (err, req, res, next) => {
  // Log the error
  const isOperational = err.isOperational !== false;

  if (isOperational) {
    logger.warn(`[${req.method}] ${req.originalUrl} - ${err.message}`);
  } else {
    logger.error(`[${req.method}] ${req.originalUrl} - ${err.message}`, {
      stack: err.stack,
      code: err.code,
    });
  }

  // Get appropriate response
  const { statusCode, message, errors } = getErrorResponse(err);

  // Build response object
  const response = {
    success: false,
    message,
  };

  // Include validation errors if present
  if (errors) {
    response.errors = errors;
  }

  // Include stack trace in development
  if (config.server.isDevelopment && !isOperational) {
    response.stack = err.stack;
  }

  // Send response
  res.status(statusCode).json(response);
};

/**
 * 404 Not Found handler for undefined routes
 */
export const notFoundHandler = (req, res) => {
  res.status(HTTP_STATUS.NOT_FOUND).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
};

/**
 * Async handler wrapper to catch async errors
 * Eliminates the need for try-catch in every controller
 */
export const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// Alias for server.js import
export const globalErrorHandler = errorHandler;

// Re-export ApiError for backward compatibility
export { ApiError } from '../utils/errors.js';
