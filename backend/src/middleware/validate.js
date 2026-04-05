/**
 * Request Validation Middleware
 * Validates incoming requests using express-validator
 */
import { validationResult, body, param, query } from 'express-validator';
import { ApiError } from '../utils/errors.js';
import { LIMITS, TRANSACTION_TYPES, ACCOUNT_TYPES, CATEGORY_TYPES, BUDGET_PERIOD_TYPES, RECURRING_FREQUENCIES } from '../config/constants.js';

/**
 * Process validation results and throw error if invalid
 */
export const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map(err => ({
      field: err.path || err.param,
      message: err.msg,
      value: err.value,
    }));

    throw ApiError.badRequest('Validation failed', formattedErrors);
  }

  next();
};

/**
 * Common validation chains
 */
export const validations = {
  // ID validation
  uuid: (field = 'id', location = 'params') => {
    const validator = location === 'params' ? param(field) :
                      location === 'body' ? body(field) : query(field);
    return validator
      .trim()
      .isUUID()
      .withMessage(`${field} must be a valid UUID`);
  },

  optionalUuid: (field, location = 'body') => {
    const validator = location === 'body' ? body(field) : query(field);
    return validator
      .optional({ nullable: true })
      .trim()
      .isUUID()
      .withMessage(`${field} must be a valid UUID`);
  },

  // String validations
  requiredString: (field, maxLength = LIMITS.NAME_MAX_LENGTH) =>
    body(field)
      .trim()
      .notEmpty()
      .withMessage(`${field} is required`)
      .isLength({ max: maxLength })
      .withMessage(`${field} cannot exceed ${maxLength} characters`),

  optionalString: (field, maxLength = LIMITS.NAME_MAX_LENGTH) =>
    body(field)
      .optional()
      .trim()
      .isLength({ max: maxLength })
      .withMessage(`${field} cannot exceed ${maxLength} characters`),

  // Amount validation
  amount: () =>
    body('amount')
      .isFloat({ min: LIMITS.MIN_AMOUNT, max: LIMITS.MAX_AMOUNT })
      .withMessage(`Amount must be between ${LIMITS.MIN_AMOUNT} and ${LIMITS.MAX_AMOUNT}`)
      .toFloat(),

  optionalAmount: () =>
    body('amount')
      .optional()
      .isFloat({ min: LIMITS.MIN_AMOUNT, max: LIMITS.MAX_AMOUNT })
      .withMessage(`Amount must be between ${LIMITS.MIN_AMOUNT} and ${LIMITS.MAX_AMOUNT}`)
      .toFloat(),

  // Date validation
  date: (field) =>
    body(field)
      .isISO8601()
      .withMessage(`${field} must be a valid date`),

  optionalDate: (field) =>
    body(field)
      .optional({ nullable: true })
      .isISO8601()
      .withMessage(`${field} must be a valid date`),

  // Enum validations
  transactionType: () =>
    body('type')
      .isIn(Object.values(TRANSACTION_TYPES))
      .withMessage(`Type must be one of: ${Object.values(TRANSACTION_TYPES).join(', ')}`),

  optionalTransactionType: () =>
    body('type')
      .optional()
      .isIn(Object.values(TRANSACTION_TYPES))
      .withMessage(`Type must be one of: ${Object.values(TRANSACTION_TYPES).join(', ')}`),

  accountType: () =>
    body('type')
      .optional()
      .isIn(Object.values(ACCOUNT_TYPES))
      .withMessage(`Type must be one of: ${Object.values(ACCOUNT_TYPES).join(', ')}`),

  categoryType: () =>
    body('type')
      .isIn(Object.values(CATEGORY_TYPES))
      .withMessage(`Type must be one of: ${Object.values(CATEGORY_TYPES).join(', ')}`),

  budgetPeriodType: () =>
    body('period_type')
      .optional()
      .isIn(Object.values(BUDGET_PERIOD_TYPES))
      .withMessage(`Period type must be one of: ${Object.values(BUDGET_PERIOD_TYPES).join(', ')}`),

  recurringFrequency: () =>
    body('frequency')
      .isIn(Object.values(RECURRING_FREQUENCIES))
      .withMessage(`Frequency must be one of: ${Object.values(RECURRING_FREQUENCIES).join(', ')}`),

  // Color validation
  color: (field = 'color') =>
    body(field)
      .optional()
      .matches(LIMITS.COLOR_PATTERN)
      .withMessage(`${field} must be a valid hex color (e.g., #FFFFFF)`),

  // Numeric validations
  positiveInt: (field) =>
    body(field)
      .isInt({ min: 1 })
      .withMessage(`${field} must be a positive integer`)
      .toInt(),

  optionalPositiveInt: (field) =>
    body(field)
      .optional()
      .isInt({ min: 1 })
      .withMessage(`${field} must be a positive integer`)
      .toInt(),

  percentage: (field) =>
    body(field)
      .optional()
      .isInt({ min: 0, max: 200 })
      .withMessage(`${field} must be between 0 and 200`)
      .toInt(),

  year: (field = 'budget_year') =>
    body(field)
      .isInt({ min: 2000, max: 2100 })
      .withMessage(`${field} must be a valid year (2000-2100)`)
      .toInt(),

  month: (field = 'budget_month') =>
    body(field)
      .optional()
      .isInt({ min: 1, max: 12 })
      .withMessage(`${field} must be between 1 and 12`)
      .toInt(),

  // Boolean validation
  optionalBoolean: (field) =>
    body(field)
      .optional()
      .isBoolean()
      .withMessage(`${field} must be a boolean`)
      .toBoolean(),

  // Currency validation
  currency: () =>
    body('currency')
      .optional()
      .isLength({ min: 3, max: 3 })
      .withMessage('Currency must be a 3-letter code'),
};

/**
 * Common validators for route parameters
 */
export const commonValidators = {
  uuid: (field = 'id') => param(field).isUUID().withMessage(`${field} must be a valid UUID`),
  queryUuid: (field) => query(field).optional().isUUID().withMessage(`${field} must be a valid UUID`),
};

// Alias for backward compatibility
export const validateRequest = validate;

export default validate;
