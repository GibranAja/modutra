/**
 * Utility Helper Functions
 * Common utility functions used across the application
 */
import { v4 as uuidv4, validate as uuidValidate } from 'uuid';
import { format, parseISO, isValid, startOfMonth, endOfMonth, startOfYear, endOfYear } from 'date-fns';

/**
 * Generate a new UUID v4
 * @returns {string} UUID
 */
export const generateId = () => uuidv4();

/**
 * Validate if a string is a valid UUID
 * @param {string} id - String to validate
 * @returns {boolean} True if valid UUID
 */
export const isValidUUID = (id) => {
  if (!id || typeof id !== 'string') return false;
  return uuidValidate(id);
};

/**
 * Parse a numeric value safely
 * @param {any} value - Value to parse
 * @param {number} defaultValue - Default if parsing fails
 * @returns {number} Parsed number
 */
export const parseNumber = (value, defaultValue = 0) => {
  const parsed = parseFloat(value);
  return isNaN(parsed) ? defaultValue : parsed;
};

/**
 * Parse an integer value safely
 * @param {any} value - Value to parse
 * @param {number} defaultValue - Default if parsing fails
 * @returns {number} Parsed integer
 */
export const parseInt = (value, defaultValue = 0) => {
  const parsed = Number.parseInt(value, 10);
  return isNaN(parsed) ? defaultValue : parsed;
};

/**
 * Parse a boolean value safely
 * @param {any} value - Value to parse
 * @param {boolean} defaultValue - Default if undefined
 * @returns {boolean} Parsed boolean
 */
export const parseBoolean = (value, defaultValue = false) => {
  if (value === undefined || value === null) return defaultValue;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    return value.toLowerCase() === 'true' || value === '1';
  }
  return Boolean(value);
};

/**
 * Format a date to YYYY-MM-DD string
 * @param {Date|string} date - Date to format
 * @returns {string|null} Formatted date string
 */
export const formatDate = (date) => {
  if (!date) return null;
  try {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return isValid(d) ? format(d, 'yyyy-MM-dd') : null;
  } catch {
    return null;
  }
};

/**
 * Format a date-time to ISO string
 * @param {Date|string} date - Date to format
 * @returns {string|null} Formatted datetime string
 */
export const formatDateTime = (date) => {
  if (!date) return null;
  try {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return isValid(d) ? d.toISOString() : null;
  } catch {
    return null;
  }
};

/**
 * Get date range for a month
 * @param {number} year - Year
 * @param {number} month - Month (1-12)
 * @returns {object} Start and end dates
 */
export const getMonthRange = (year, month) => {
  const date = new Date(year, month - 1, 1);
  return {
    startDate: format(startOfMonth(date), 'yyyy-MM-dd'),
    endDate: format(endOfMonth(date), 'yyyy-MM-dd'),
  };
};

/**
 * Get date range for a year
 * @param {number} year - Year
 * @returns {object} Start and end dates
 */
export const getYearRange = (year) => {
  const date = new Date(year, 0, 1);
  return {
    startDate: format(startOfYear(date), 'yyyy-MM-dd'),
    endDate: format(endOfYear(date), 'yyyy-MM-dd'),
  };
};

/**
 * Convert undefined values to null for database operations
 * @param {any} value - Value to check
 * @returns {any} Value or null
 */
export const nullIfUndefined = (value) => {
  return value === undefined ? null : value;
};

/**
 * Convert empty string to null
 * @param {any} value - Value to check
 * @returns {any} Value or null
 */
export const nullIfEmpty = (value) => {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  return value;
};

/**
 * Safely parse JSON string
 * @param {string} jsonString - JSON string to parse
 * @param {any} defaultValue - Default value if parsing fails
 * @returns {any} Parsed object or default value
 */
export const safeJsonParse = (jsonString, defaultValue = null) => {
  if (!jsonString) return defaultValue;
  try {
    return JSON.parse(jsonString);
  } catch {
    return defaultValue;
  }
};

/**
 * Safely stringify to JSON
 * @param {any} value - Value to stringify
 * @returns {string|null} JSON string or null
 */
export const safeJsonStringify = (value) => {
  if (value === undefined || value === null) return null;
  try {
    return JSON.stringify(value);
  } catch {
    return null;
  }
};

/**
 * Remove undefined properties from an object
 * @param {object} obj - Object to clean
 * @returns {object} Cleaned object
 */
export const removeUndefined = (obj) => {
  return Object.fromEntries(
    Object.entries(obj).filter(([_, value]) => value !== undefined)
  );
};

/**
 * Pick specific properties from an object
 * @param {object} obj - Source object
 * @param {string[]} keys - Keys to pick
 * @returns {object} New object with only specified keys
 */
export const pick = (obj, keys) => {
  return keys.reduce((acc, key) => {
    if (obj.hasOwnProperty(key)) {
      acc[key] = obj[key];
    }
    return acc;
  }, {});
};

/**
 * Omit specific properties from an object
 * @param {object} obj - Source object
 * @param {string[]} keys - Keys to omit
 * @returns {object} New object without specified keys
 */
export const omit = (obj, keys) => {
  return Object.fromEntries(
    Object.entries(obj).filter(([key]) => !keys.includes(key))
  );
};

/**
 * Calculate percentage
 * @param {number} value - Current value
 * @param {number} total - Total value
 * @param {number} decimals - Decimal places
 * @returns {number} Percentage
 */
export const calculatePercentage = (value, total, decimals = 2) => {
  if (total === 0) return 0;
  return Number(((value / total) * 100).toFixed(decimals));
};

/**
 * Clamp a number between min and max
 * @param {number} value - Value to clamp
 * @param {number} min - Minimum value
 * @param {number} max - Maximum value
 * @returns {number} Clamped value
 */
export const clamp = (value, min, max) => {
  return Math.max(min, Math.min(max, value));
};

export default {
  generateId,
  isValidUUID,
  parseNumber,
  parseInt,
  parseBoolean,
  formatDate,
  formatDateTime,
  getMonthRange,
  getYearRange,
  nullIfUndefined,
  nullIfEmpty,
  safeJsonParse,
  safeJsonStringify,
  removeUndefined,
  pick,
  omit,
  calculatePercentage,
  clamp,
};
