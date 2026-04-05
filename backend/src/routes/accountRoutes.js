/**
 * Account Routes
 * Defines API endpoints for account operations
 */
import { Router } from 'express';
import accountController from '../controllers/accountController.js';
import { validateRequest, commonValidators } from '../middleware/validate.js';
import { body } from 'express-validator';

const router = Router();

// Validation chains
const createAccountValidation = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }),
  body('type').isIn(['cash', 'bank', 'credit_card', 'e_wallet', 'investment', 'savings', 'other']).withMessage('Invalid account type'),
  body('initial_balance').optional().isFloat().withMessage('Initial balance must be a number'),
  body('currency').optional().isLength({ min: 3, max: 3 }).withMessage('Currency must be 3 characters'),
  body('color').optional().matches(/^#[0-9A-Fa-f]{6}$/).withMessage('Invalid color format'),
  body('icon').optional().isString(),
  body('description').optional().isString().isLength({ max: 500 }),
  body('is_active').optional().isBoolean(),
];

const updateAccountValidation = [
  body('name').optional().trim().notEmpty().isLength({ max: 100 }),
  body('type').optional().isIn(['cash', 'bank', 'credit_card', 'e_wallet', 'investment', 'savings', 'other']),
  body('initial_balance').optional().isFloat(),
  body('currency').optional().isLength({ min: 3, max: 3 }),
  body('color').optional().matches(/^#[0-9A-Fa-f]{6}$/),
  body('icon').optional().isString(),
  body('description').optional().isString().isLength({ max: 500 }),
  body('is_active').optional().isBoolean(),
];

const reorderValidation = [
  body('accounts').isArray({ min: 1 }).withMessage('Accounts array is required'),
  body('accounts.*.id').isUUID().withMessage('Valid account ID is required'),
  body('accounts.*.sort_order').isInt({ min: 0 }).withMessage('Sort order must be a non-negative integer'),
];

// Routes
router.get('/', accountController.getAll.bind(accountController));

router.get('/:id',
  commonValidators.uuid('id'),
  validateRequest,
  accountController.getById.bind(accountController)
);

router.post('/',
  createAccountValidation,
  validateRequest,
  accountController.create.bind(accountController)
);

router.put('/reorder',
  reorderValidation,
  validateRequest,
  accountController.reorder.bind(accountController)
);

router.put('/:id',
  commonValidators.uuid('id'),
  updateAccountValidation,
  validateRequest,
  accountController.update.bind(accountController)
);

router.delete('/:id',
  commonValidators.uuid('id'),
  validateRequest,
  accountController.delete.bind(accountController)
);

router.put('/:id/recalculate',
  commonValidators.uuid('id'),
  validateRequest,
  accountController.recalculateBalance.bind(accountController)
);

router.get('/:id/summary',
  commonValidators.uuid('id'),
  validateRequest,
  accountController.getSummary.bind(accountController)
);

// PATCH /accounts/:id/balance - Update balance directly
router.patch('/:id/balance',
  commonValidators.uuid('id'),
  body('amount').isFloat().withMessage('Amount is required and must be a number'),
  validateRequest,
  accountController.updateBalance.bind(accountController)
);

export default router;
