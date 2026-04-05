/**
 * API Response Helpers
 * Standardized response formatting for consistency
 */
import { HTTP_STATUS } from '../config/constants.js';

/**
 * Create a successful response object
 * @param {any} data - Response data
 * @param {string} message - Optional success message
 * @param {object} meta - Optional metadata (pagination, etc.)
 * @returns {object} Formatted response
 */
export const successResponse = (data, message = null, meta = null) => {
  const response = {
    success: true,
  };

  if (message) {
    response.message = message;
  }

  if (data !== undefined) {
    response.data = data;
  }

  if (meta) {
    Object.assign(response, meta);
  }

  return response;
};

/**
 * Create an error response object
 * @param {string} message - Error message
 * @param {array} errors - Optional array of error details
 * @returns {object} Formatted error response
 */
export const errorResponse = (message, errors = null) => {
  const response = {
    success: false,
    message,
  };

  if (errors) {
    response.errors = errors;
  }

  return response;
};

/**
 * Create a paginated response object
 * @param {array} data - Array of data items
 * @param {number} total - Total count of items
 * @param {number} limit - Items per page
 * @param {number} offset - Current offset
 * @returns {object} Formatted paginated response
 */
export const paginatedResponse = (data, total, limit, offset) => {
  return {
    success: true,
    data,
    pagination: {
      total,
      limit: parseInt(limit, 10),
      offset: parseInt(offset, 10),
      hasMore: parseInt(offset, 10) + data.length < total,
      page: Math.floor(parseInt(offset, 10) / parseInt(limit, 10)) + 1,
      totalPages: Math.ceil(total / parseInt(limit, 10)),
    },
  };
};

/**
 * Send a JSON success response
 * @param {object} res - Express response object
 * @param {any} data - Response data
 * @param {string} message - Optional success message
 * @param {number} statusCode - HTTP status code (default 200)
 */
export const sendSuccess = (res, data, message = null, statusCode = HTTP_STATUS.OK) => {
  return res.status(statusCode).json(successResponse(data, message));
};

/**
 * Send a created response (201)
 * @param {object} res - Express response object
 * @param {any} data - Created resource data
 * @param {string} message - Success message
 */
export const sendCreated = (res, data, message = 'Resource created successfully') => {
  return res.status(HTTP_STATUS.CREATED).json(successResponse(data, message));
};

/**
 * Send a no content response (204)
 * @param {object} res - Express response object
 */
export const sendNoContent = (res) => {
  return res.status(HTTP_STATUS.NO_CONTENT).send();
};

/**
 * Send an error response
 * @param {object} res - Express response object
 * @param {string} message - Error message
 * @param {number} statusCode - HTTP status code
 * @param {array} errors - Optional error details
 */
export const sendError = (res, message, statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR, errors = null) => {
  return res.status(statusCode).json(errorResponse(message, errors));
};

/**
 * Send a paginated response
 * @param {object} res - Express response object
 * @param {array} data - Array of data items
 * @param {number} total - Total count
 * @param {number} limit - Items per page
 * @param {number} offset - Current offset
 */
export const sendPaginated = (res, data, total, limit, offset) => {
  return res.status(HTTP_STATUS.OK).json(paginatedResponse(data, total, limit, offset));
};

export default {
  successResponse,
  errorResponse,
  paginatedResponse,
  sendSuccess,
  sendCreated,
  sendNoContent,
  sendError,
  sendPaginated,
};
