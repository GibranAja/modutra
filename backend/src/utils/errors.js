/**
 * Custom API Error Classes
 * Provides consistent error handling across the application
 */
import { HTTP_STATUS } from '../config/constants.js';

/**
 * Base API Error class
 * All custom errors should extend this class
 */
export class ApiError extends Error {
  constructor(statusCode, message, errors = null, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = isOperational;
    this.timestamp = new Date().toISOString();

    // Maintains proper stack trace for debugging
    Error.captureStackTrace(this, this.constructor);
    this.name = this.constructor.name;
  }

  /**
   * Create a 400 Bad Request error
   */
  static badRequest(message = 'Bad request', errors = null) {
    return new ApiError(HTTP_STATUS.BAD_REQUEST, message, errors);
  }

  /**
   * Create a 401 Unauthorized error
   */
  static unauthorized(message = 'Unauthorized') {
    return new ApiError(HTTP_STATUS.UNAUTHORIZED, message);
  }

  /**
   * Create a 403 Forbidden error
   */
  static forbidden(message = 'Forbidden') {
    return new ApiError(HTTP_STATUS.FORBIDDEN, message);
  }

  /**
   * Create a 404 Not Found error
   */
  static notFound(message = 'Resource not found') {
    return new ApiError(HTTP_STATUS.NOT_FOUND, message);
  }

  /**
   * Create a 409 Conflict error
   */
  static conflict(message = 'Resource conflict') {
    return new ApiError(HTTP_STATUS.CONFLICT, message);
  }

  /**
   * Create a 422 Unprocessable Entity error
   */
  static unprocessableEntity(message = 'Unprocessable entity', errors = null) {
    return new ApiError(HTTP_STATUS.UNPROCESSABLE_ENTITY, message, errors);
  }

  /**
   * Create a 500 Internal Server Error
   */
  static internal(message = 'Internal server error') {
    return new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, message, null, false);
  }

  /**
   * Create error from database error
   */
  static fromDatabaseError(error) {
    // Handle MySQL duplicate entry error
    if (error.code === 'ER_DUP_ENTRY') {
      return new ApiError(HTTP_STATUS.CONFLICT, 'Duplicate entry exists');
    }

    // Handle foreign key constraint error
    if (error.code === 'ER_NO_REFERENCED_ROW_2' || error.code === 'ER_NO_REFERENCED_ROW') {
      return new ApiError(HTTP_STATUS.BAD_REQUEST, 'Referenced resource does not exist');
    }

    // Handle foreign key delete restriction
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return new ApiError(HTTP_STATUS.CONFLICT, 'Cannot delete resource with existing references');
    }

    // Handle data too long error
    if (error.code === 'ER_DATA_TOO_LONG') {
      return new ApiError(HTTP_STATUS.BAD_REQUEST, 'Data exceeds maximum allowed length');
    }

    // Default to internal error
    return new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Database operation failed', null, false);
  }

  /**
   * Convert error to JSON response format
   */
  toJSON() {
    return {
      success: false,
      message: this.message,
      errors: this.errors,
      timestamp: this.timestamp,
    };
  }
}

/**
 * Validation Error class
 * Used specifically for input validation failures
 */
export class ValidationError extends ApiError {
  constructor(message = 'Validation failed', errors = null) {
    super(HTTP_STATUS.BAD_REQUEST, message, errors);
    this.name = 'ValidationError';
  }
}

/**
 * Not Found Error class
 * Used when a resource cannot be found
 */
export class NotFoundError extends ApiError {
  constructor(resource = 'Resource', identifier = '') {
    const message = identifier
      ? `${resource} with ID '${identifier}' not found`
      : `${resource} not found`;
    super(HTTP_STATUS.NOT_FOUND, message);
    this.name = 'NotFoundError';
    this.resource = resource;
    this.identifier = identifier;
  }
}

/**
 * Conflict Error class
 * Used for duplicate resources or conflicting state
 */
export class ConflictError extends ApiError {
  constructor(message = 'Resource conflict') {
    super(HTTP_STATUS.CONFLICT, message);
    this.name = 'ConflictError';
  }
}

/**
 * Database Error class
 * Used for database operation failures
 */
export class DatabaseError extends ApiError {
  constructor(message = 'Database operation failed', originalError = null) {
    super(HTTP_STATUS.INTERNAL_SERVER_ERROR, message, null, false);
    this.name = 'DatabaseError';
    this.originalError = originalError;
  }
}

export default ApiError;
