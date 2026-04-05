/**
 * Budget Routes
 * Defines API endpoints for budget operations
 */
import { Router } from 'express';
import budgetController from '../controllers/budgetController.js';
import { validateRequest, commonValidators } from '../middleware/validate.js';
import { body, query } from 'express-validator';

const router = Router();

// Validation chains
const getBudgetsValidation = [
  query('year').optional().isInt({ min: 2000, max: 2100 }),
  query('month').optional().isInt({ min: 1, max: 12 }),
  query('include_inactive').optional().isBoolean(),
];

const createBudgetValidation = [
  body('category_id').isUUID().withMessage('Valid category ID is required'),
  body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than 0'),
  body('period_type').isIn(['monthly', 'yearly', 'custom']).withMessage('Invalid period type'),
  body('start_date').optional().isISO8601(),
  body('end_date').optional().isISO8601(),
  body('alert_threshold').optional().isFloat({ min: 0, max: 100 }),
  body('rollover_enabled').optional().isBoolean(),
  body('notes').optional().isString().isLength({ max: 500 }),
  body('is_active').optional().isBoolean(),
];

const updateBudgetValidation = [
  body('category_id').optional().isUUID(),
  body('amount').optional().isFloat({ gt: 0 }),
  body('period_type').optional().isIn(['monthly', 'yearly', 'custom']),
  body('start_date').optional().isISO8601(),
  body('end_date').optional().isISO8601(),
  body('alert_threshold').optional().isFloat({ min: 0, max: 100 }),
  body('rollover_enabled').optional().isBoolean(),
  body('notes').optional().isString().isLength({ max: 500 }),
  body('is_active').optional().isBoolean(),
];

const getSummaryValidation = [
  query('year').optional().isInt({ min: 2000, max: 2100 }),
  query('month').optional().isInt({ min: 1, max: 12 }),
];

// Routes
router.get('/',
  getBudgetsValidation,
  validateRequest,
  budgetController.getAll.bind(budgetController)
);

router.get('/summary',
  getSummaryValidation,
  validateRequest,
  budgetController.getSummary.bind(budgetController)
);

router.get('/:id',
  commonValidators.uuid('id'),
  validateRequest,
  budgetController.getById.bind(budgetController)
);

router.post('/',
  createBudgetValidation,
  validateRequest,
  budgetController.create.bind(budgetController)
);

router.put('/:id',
  commonValidators.uuid('id'),
  updateBudgetValidation,
  validateRequest,
  budgetController.update.bind(budgetController)
);

router.delete('/:id',
  commonValidators.uuid('id'),
  validateRequest,
  budgetController.delete.bind(budgetController)
);

router.get('/:id/alerts',
  commonValidators.uuid('id'),
  validateRequest,
  budgetController.getAlerts.bind(budgetController)
);

router.get('/:id/progress',
  commonValidators.uuid('id'),
  validateRequest,
  budgetController.getProgress.bind(budgetController)
);

router.put('/:id/alerts/:alertId/dismiss',
  commonValidators.uuid('id'),
  commonValidators.uuid('alertId'),
  validateRequest,
  budgetController.dismissAlert.bind(budgetController)
);

router.put('/:id/rollover',
  commonValidators.uuid('id'),
  validateRequest,
  budgetController.processRollover.bind(budgetController)
);

export default router;
