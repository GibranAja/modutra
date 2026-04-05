/**
 * Logger Utility
 * Simple, clean logging for debugging without sensitive data leakage
 */
import config from '../config/index.js';

const LOG_LEVELS = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
};

const currentLevel = LOG_LEVELS[config.logging.level] || LOG_LEVELS.info;

/**
 * Get formatted timestamp
 */
const getTimestamp = () => {
  return new Date().toISOString();
};

/**
 * Format log message
 */
const formatMessage = (level, message, meta = null) => {
  const timestamp = getTimestamp();
  const prefix = `[${timestamp}] [${level.toUpperCase()}]`;

  if (meta) {
    return `${prefix} ${message} ${JSON.stringify(sanitizeMeta(meta))}`;
  }

  return `${prefix} ${message}`;
};

/**
 * Sanitize metadata to remove sensitive information
 */
const sanitizeMeta = (meta) => {
  if (!meta || typeof meta !== 'object') return meta;

  const sanitized = { ...meta };
  const sensitiveKeys = ['password', 'token', 'secret', 'authorization', 'cookie'];

  for (const key of Object.keys(sanitized)) {
    if (sensitiveKeys.some(sk => key.toLowerCase().includes(sk))) {
      sanitized[key] = '[REDACTED]';
    }
  }

  return sanitized;
};

/**
 * Log error messages
 */
export const error = (message, meta = null) => {
  if (currentLevel >= LOG_LEVELS.error) {
    console.error(formatMessage('error', message, meta));
  }
};

/**
 * Log warning messages
 */
export const warn = (message, meta = null) => {
  if (currentLevel >= LOG_LEVELS.warn) {
    console.warn(formatMessage('warn', message, meta));
  }
};

/**
 * Log info messages
 */
export const info = (message, meta = null) => {
  if (currentLevel >= LOG_LEVELS.info) {
    console.log(formatMessage('info', message, meta));
  }
};

/**
 * Log debug messages
 */
export const debug = (message, meta = null) => {
  if (currentLevel >= LOG_LEVELS.debug) {
    console.log(formatMessage('debug', message, meta));
  }
};

/**
 * Log HTTP request
 */
export const request = (req, duration = null) => {
  if (currentLevel >= LOG_LEVELS.info) {
    const statusSymbol = duration !== null ? '✓' : '→';
    const durationStr = duration !== null ? ` [${duration}ms]` : '';
    console.log(`${statusSymbol} ${req.method} ${req.originalUrl}${durationStr}`);
  }
};

/**
 * Log database query (only in debug mode)
 */
export const query = (sql, duration = null) => {
  if (currentLevel >= LOG_LEVELS.debug) {
    const durationStr = duration !== null ? ` [${duration}ms]` : '';
    // Truncate long queries for readability
    const truncatedSql = sql.length > 200 ? sql.substring(0, 200) + '...' : sql;
    console.log(`[DB]${durationStr} ${truncatedSql}`);
  }
};

export const logger = {
  error,
  warn,
  info,
  debug,
  request,
  query,
};

export default logger;
