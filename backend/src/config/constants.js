/**
 * Application Constants
 * Centralized constant definitions for consistency
 */

// HTTP Status Codes
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
};

// Transaction Types
export const TRANSACTION_TYPES = {
  INCOME: 'income',
  EXPENSE: 'expense',
  TRANSFER: 'transfer',
};

// Account Types
export const ACCOUNT_TYPES = {
  BANK: 'bank',
  CASH: 'cash',
  CREDIT_CARD: 'credit_card',
  E_WALLET: 'e_wallet',
  INVESTMENT: 'investment',
  SAVINGS: 'savings',
  OTHER: 'other',
};

// Category Types
export const CATEGORY_TYPES = {
  INCOME: 'income',
  EXPENSE: 'expense',
};

// Budget Period Types
export const BUDGET_PERIOD_TYPES = {
  WEEKLY: 'weekly',
  MONTHLY: 'monthly',
  YEARLY: 'yearly',
  CUSTOM: 'custom',
};

// Recurring Frequencies
export const RECURRING_FREQUENCIES = {
  DAILY: 'daily',
  WEEKLY: 'weekly',
  BIWEEKLY: 'biweekly',
  MONTHLY: 'monthly',
  QUARTERLY: 'quarterly',
  YEARLY: 'yearly',
};

// Alert Types
export const ALERT_TYPES = {
  WARNING: 'warning',
  CRITICAL: 'critical',
  EXCEEDED: 'exceeded',
};

// Settings Types
export const SETTING_TYPES = {
  STRING: 'string',
  NUMBER: 'number',
  BOOLEAN: 'boolean',
  JSON: 'json',
};

// Default Values
export const DEFAULTS = {
  CURRENCY: 'IDR',
  COLOR: '#083433',
  ICON: 'fa-tag',
  ACCOUNT_ICON: 'fa-wallet',
  WARNING_THRESHOLD: 80,
  CRITICAL_THRESHOLD: 100,
};

// Validation Limits
export const LIMITS = {
  NAME_MAX_LENGTH: 100,
  DESCRIPTION_MAX_LENGTH: 255,
  NOTES_MAX_LENGTH: 1000,
  COLOR_PATTERN: /^#[0-9A-Fa-f]{6}$/,
  MIN_AMOUNT: 0.01,
  MAX_AMOUNT: 999999999999.99,
};

// Sort Options
export const SORT_DIRECTIONS = {
  ASC: 'ASC',
  DESC: 'DESC',
};

// Valid sortable columns for transactions
export const TRANSACTION_SORT_COLUMNS = [
  'transaction_date',
  'amount',
  'created_at',
  'description',
];
