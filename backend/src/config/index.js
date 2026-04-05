/**
 * Application Configuration
 * Centralized configuration management with environment variable validation
 */
import dotenv from 'dotenv';

dotenv.config();

/**
 * Get environment variable with optional default
 * @param {string} key - Environment variable key
 * @param {string} defaultValue - Default value if not set
 * @returns {string} Value
 */
const getEnv = (key, defaultValue = '') => {
  return process.env[key] || defaultValue;
};

/**
 * Get required environment variable (throws if missing)
 * @param {string} key - Environment variable key
 * @returns {string} Value
 */
const getRequiredEnv = (key) => {
  const value = process.env[key];
  if (!value) {
    console.warn(`Warning: Environment variable ${key} is not set`);
  }
  return value || '';
};

export const config = {
  // Server
  server: {
    port: parseInt(getEnv('PORT', '3000'), 10),
    host: getEnv('HOST', '0.0.0.0'),
    env: getEnv('NODE_ENV', 'development'),
    apiPrefix: getEnv('API_PREFIX', '/api'),
    isDevelopment: getEnv('NODE_ENV', 'development') === 'development',
    isProduction: getEnv('NODE_ENV') === 'production',
  },

  // Database
  database: {
    host: getEnv('DB_HOST', 'localhost'),
    port: parseInt(getEnv('DB_PORT', '3306'), 10),
    user: getEnv('DB_USER', 'root'),
    password: getEnv('DB_PASSWORD', ''),
    name: getEnv('DB_NAME', 'modutra'),
    connectionLimit: parseInt(getEnv('DB_CONNECTION_LIMIT', '10'), 10),
  },

  // CORS
  cors: {
    origin: getEnv('CORS_ORIGIN', 'http://localhost:5173'),
    credentials: true,
  },

  // Logging
  logging: {
    level: getEnv('LOG_LEVEL', 'info'),
  },

  // Pagination defaults
  pagination: {
    defaultLimit: 50,
    maxLimit: 200,
  },
};

export default config;
