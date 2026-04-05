/**
 * Recurring Routes
 * Defines API endpoints for recurring transaction operations
 */
import { Router } from 'express';
import recurringController from '../controllers/recurringController.js';
import { validateRequest, commonValidators } from '../middleware/validate.js';
import { body, query } from 'express-validator';

const router = Router();

// Validation chains
const getRecurringValidation = [
  query('include_inactive').optional().isBoolean(),
];

const createRecurringValidation = [
  body('account_id').isUUID().withMessage('Please select a valid account'),
  body('category_id').optional({ nullable: true }).isUUID().withMessage('Please select a valid category'),
  body('type').isIn(['income', 'expense', 'transfer']).withMessage('Please select a transaction type (income or expense)'),
  body('amount').isFloat({ gt: 0 }).withMessage('Please enter an amount greater than 0'),
  body('name').optional().trim().isLength({ max: 255 }).withMessage('Name cannot exceed 255 characters'),
  body('description').optional().trim().isLength({ max: 255 }).withMessage('Description cannot exceed 255 characters'),
  body('frequency').isIn(['daily', 'weekly', 'biweekly', 'monthly', 'quarterly', 'yearly']).withMessage('Please select a valid frequency'),
  body('interval_value').optional().isInt({ min: 1 }).withMessage('Interval must be at least 1'),
  body('start_date').isISO8601().withMessage('Please select a valid start date'),
  body('end_date').optional({ nullable: true }).isISO8601().withMessage('Please select a valid end date'),
  body('day_of_month').optional().isInt({ min: 1, max: 31 }).withMessage('Day of month must be between 1 and 31'),
  body('day_of_week').optional().isInt({ min: 0, max: 6 }).withMessage('Day of week must be between 0 and 6'),
  body('notes').optional().isString().isLength({ max: 1000 }).withMessage('Notes cannot exceed 1000 characters'),
  body('is_active').optional().isBoolean().withMessage('Active status must be true or false'),
  body('auto_create').optional().isBoolean().withMessage('Auto create must be true or false'),
];

const updateRecurringValidation = [
  body('account_id').optional().isUUID().withMessage('Please select a valid account'),
  body('category_id').optional({ nullable: true }).isUUID().withMessage('Please select a valid category'),
  body('type').optional().isIn(['income', 'expense', 'transfer']).withMessage('Please select a transaction type (income or expense)'),
  body('amount').optional().isFloat({ gt: 0 }).withMessage('Please enter an amount greater than 0'),
  body('name').optional().trim().isLength({ max: 255 }).withMessage('Name cannot exceed 255 characters'),
  body('description').optional().trim().isLength({ max: 255 }).withMessage('Description cannot exceed 255 characters'),
  body('frequency').optional().isIn(['daily', 'weekly', 'biweekly', 'monthly', 'quarterly', 'yearly']).withMessage('Please select a valid frequency'),
  body('interval_value').optional().isInt({ min: 1 }).withMessage('Interval must be at least 1'),
  body('start_date').optional().isISO8601().withMessage('Please select a valid start date'),
  body('end_date').optional({ nullable: true }).isISO8601().withMessage('Please select a valid end date'),
  body('day_of_month').optional().isInt({ min: 1, max: 31 }).withMessage('Day of month must be between 1 and 31'),
  body('day_of_week').optional().isInt({ min: 0, max: 6 }).withMessage('Day of week must be between 0 and 6'),
  body('notes').optional().isString().isLength({ max: 1000 }).withMessage('Notes cannot exceed 1000 characters'),
  body('is_active').optional().isBoolean().withMessage('Active status must be true or false'),
  body('auto_create').optional().isBoolean().withMessage('Auto create must be true or false'),
];

// Routes
router.get('/',
  getRecurringValidation,
  validateRequest,
  recurringController.getAll.bind(recurringController)
);

router.get('/due',
  recurringController.getDue.bind(recurringController)
);

router.post('/process',
  recurringController.processDue.bind(recurringController)
);

router.get('/:id',
  commonValidators.uuid('id'),
  validateRequest,
  recurringController.getById.bind(recurringController)
);

router.post('/',
  createRecurringValidation,
  validateRequest,
  recurringController.create.bind(recurringController)
);

router.put('/:id',
  commonValidators.uuid('id'),
  updateRecurringValidation,
  validateRequest,
  recurringController.update.bind(recurringController)
);

router.delete('/:id',
  commonValidators.uuid('id'),
  validateRequest,
  recurringController.delete.bind(recurringController)
);

router.put('/:id/skip',
  commonValidators.uuid('id'),
  validateRequest,
  recurringController.skipNext.bind(recurringController)
);

router.put('/:id/pause',
  commonValidators.uuid('id'),
  validateRequest,
  recurringController.togglePause.bind(recurringController)
);

// Backward compatible route for frontend - PATCH /recurring/:id/toggle
router.patch('/:id/toggle',
  commonValidators.uuid('id'),
  validateRequest,
  recurringController.togglePause.bind(recurringController)
);

export default router;
