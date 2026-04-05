/**
 * Transaction Routes
 * Defines API endpoints for transaction operations
 */
import { Router } from 'express';
import transactionController from '../controllers/transactionController.js';
import { validateRequest, commonValidators } from '../middleware/validate.js';
import { body, query } from 'express-validator';

const router = Router();

// Validation chains
const getTransactionsValidation = [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('account_id').optional().isUUID(),
  query('category_id').optional().isUUID(),
  query('type').optional().isIn(['income', 'expense', 'transfer']),
  query('start_date').optional().isISO8601(),
  query('end_date').optional().isISO8601(),
  query('is_reconciled').optional().isBoolean(),
  query('is_pending').optional().isBoolean(),
];

const createTransactionValidation = [
  body('account_id').isUUID().withMessage('Valid account ID is required'),
  body('category_id').optional({ nullable: true }).isUUID(),
  body('type').isIn(['income', 'expense', 'transfer']).withMessage('Invalid transaction type'),
  body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than 0'),
  body('transaction_date').isISO8601().withMessage('Valid date is required'),
  body('description').optional().trim().isLength({ max: 255 }),
  body('notes').optional().trim().isLength({ max: 1000 }),
  body('is_reconciled').optional().isBoolean(),
  body('is_pending').optional().isBoolean(),
  body('transfer_account_id').optional({ nullable: true }).isUUID(),
];

const updateTransactionValidation = [
  body('account_id').optional().isUUID(),
  body('category_id').optional({ nullable: true }).isUUID(),
  body('type').optional().isIn(['income', 'expense', 'transfer']),
  body('amount').optional().isFloat({ gt: 0 }),
  body('transaction_date').optional().isISO8601(),
  body('description').optional().trim().isLength({ max: 255 }),
  body('notes').optional().trim().isLength({ max: 1000 }),
  body('is_reconciled').optional().isBoolean(),
  body('is_pending').optional().isBoolean(),
  body('transfer_account_id').optional({ nullable: true }).isUUID(),
];

const bulkCreateValidation = [
  body('transactions').isArray({ min: 1, max: 100 }).withMessage('Transactions array is required (max 100)'),
  body('transactions.*.account_id').isUUID(),
  body('transactions.*.type').isIn(['income', 'expense', 'transfer']),
  body('transactions.*.amount').isFloat({ gt: 0 }),
  body('transactions.*.transaction_date').isISO8601(),
];

const bulkDeleteValidation = [
  body('ids').isArray({ min: 1, max: 100 }).withMessage('IDs array is required (max 100)'),
  body('ids.*').isUUID(),
];

// Routes
router.get('/',
  getTransactionsValidation,
  validateRequest,
  transactionController.getAll.bind(transactionController)
);

router.get('/recent',
  query('limit').optional().isInt({ min: 1, max: 50 }),
  validateRequest,
  transactionController.getRecent.bind(transactionController)
);

router.get('/:id',
  commonValidators.uuid('id'),
  validateRequest,
  transactionController.getById.bind(transactionController)
);

router.post('/',
  createTransactionValidation,
  validateRequest,
  transactionController.create.bind(transactionController)
);

router.post('/bulk',
  bulkCreateValidation,
  validateRequest,
  transactionController.bulkCreate.bind(transactionController)
);

router.put('/:id',
  commonValidators.uuid('id'),
  updateTransactionValidation,
  validateRequest,
  transactionController.update.bind(transactionController)
);

router.delete('/:id',
  commonValidators.uuid('id'),
  validateRequest,
  transactionController.delete.bind(transactionController)
);

router.delete('/bulk',
  bulkDeleteValidation,
  validateRequest,
  transactionController.bulkDelete.bind(transactionController)
);

router.put('/:id/reconcile',
  commonValidators.uuid('id'),
  validateRequest,
  transactionController.toggleReconcile.bind(transactionController)
);

export default router;
