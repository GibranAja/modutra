/**
 * Database Connection Module
 * Provides MySQL connection pool and query utilities
 */
import mysql from 'mysql2/promise';
import config from '../config/index.js';
import logger from '../utils/logger.js';
import { DatabaseError } from '../utils/errors.js';

/**
 * MySQL connection pool configuration
 */
const poolConfig = {
  host: config.database.host,
  port: config.database.port,
  user: config.database.user,
  password: config.database.password,
  database: config.database.name,
  waitForConnections: true,
  connectionLimit: config.database.connectionLimit,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
  // Automatic timezone handling
  timezone: 'local',
  // Support for multiple statements (migrations)
  multipleStatements: false,
};

// Create connection pool
const pool = mysql.createPool(poolConfig);

/**
 * Execute a query with parameters
 * Handles errors gracefully and logs queries in debug mode
 * @param {string} sql - SQL query string
 * @param {Array} params - Query parameters
 * @returns {Promise<Array>} Query results
 */
export const query = async (sql, params = []) => {
  const startTime = Date.now();

  try {
    const [results] = await pool.query(sql, params);

    // Log query duration in debug mode
    if (config.server.isDevelopment) {
      const duration = Date.now() - startTime;
      logger.query(sql.replace(/\s+/g, ' ').trim(), duration);
    }

    return results;
  } catch (error) {
    logger.error('Database query error:', {
      message: error.message,
      code: error.code,
      sql: sql.substring(0, 100),
    });
    throw error;
  }
};

/**
 * Execute a single row query (returns first result or null)
 * @param {string} sql - SQL query string
 * @param {Array} params - Query parameters
 * @returns {Promise<Object|null>} Single result or null
 */
export const queryOne = async (sql, params = []) => {
  const results = await query(sql, params);
  return results.length > 0 ? results[0] : null;
};

/**
 * Execute a transaction with automatic rollback on error
 * @param {Function} callback - Transaction callback function
 * @returns {Promise<any>} Transaction result
 */
export const transaction = async (callback) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Provide connection-specific query helper
    const connQuery = async (sql, params = []) => {
      const [results] = await connection.query(sql, params);
      return results;
    };

    const connExecute = async (sql, params = []) => {
      const [results] = await connection.execute(sql, params);
      return results;
    };

    const result = await callback({
      query: connQuery,
      execute: connExecute,
      connection,
    });

    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    logger.error('Transaction rolled back:', { message: error.message });
    throw error;
  } finally {
    connection.release();
  }
};

/**
 * Execute multiple queries in a transaction
 * @param {Array<{sql: string, params: Array}>} queries - Array of query objects
 * @returns {Promise<Array>} Array of results
 */
export const transactionBatch = async (queries) => {
  return transaction(async ({ query: txQuery }) => {
    const results = [];
    for (const { sql, params } of queries) {
      results.push(await txQuery(sql, params));
    }
    return results;
  });
};

/**
 * Test database connection
 * @returns {Promise<boolean>} Connection status
 */
export const testConnection = async () => {
  try {
    const connection = await pool.getConnection();
    await connection.ping();
    connection.release();
    logger.info('✅ Database connection successful');
    return true;
  } catch (error) {
    logger.error('❌ Database connection failed:', { message: error.message });
    return false;
  }
};

/**
 * Get pool statistics
 * @returns {Object} Pool stats
 */
export const getPoolStats = () => {
  const poolState = pool.pool;
  return {
    totalConnections: poolState._allConnections?.length || 0,
    freeConnections: poolState._freeConnections?.length || 0,
    connectionQueue: poolState._connectionQueue?.length || 0,
  };
};

/**
 * Close all pool connections (for graceful shutdown)
 */
export const closePool = async () => {
  try {
    await pool.end();
    logger.info('Database pool closed');
  } catch (error) {
    logger.error('Error closing database pool:', { message: error.message });
  }
};

// Export pool for direct access if needed
export default pool;
