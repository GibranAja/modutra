/**
 * Category Routes
 * Defines API endpoints for category operations
 */
import { Router } from 'express';
import categoryController from '../controllers/categoryController.js';
import { validateRequest, commonValidators } from '../middleware/validate.js';
import { body, query } from 'express-validator';

const router = Router();

// Validation chains
const createCategoryValidation = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }),
  body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense'),
  body('parent_id').optional({ nullable: true }).isUUID(),
  body('color').optional().matches(/^#[0-9A-Fa-f]{6}$/).withMessage('Invalid color format'),
  body('icon').optional().isString(),
  body('budget_default').optional().isFloat({ min: 0 }),
  body('is_active').optional().isBoolean(),
];

const updateCategoryValidation = [
  body('name').optional().trim().notEmpty().isLength({ max: 100 }),
  body('type').optional().isIn(['income', 'expense']),
  body('parent_id').optional({ nullable: true }).isUUID(),
  body('color').optional().matches(/^#[0-9A-Fa-f]{6}$/),
  body('icon').optional().isString(),
  body('budget_default').optional().isFloat({ min: 0 }),
  body('is_active').optional().isBoolean(),
];

const reorderValidation = [
  body('categories').isArray({ min: 1 }).withMessage('Categories array is required'),
  body('categories.*.id').isUUID().withMessage('Valid category ID is required'),
  body('categories.*.sort_order').isInt({ min: 0 }).withMessage('Sort order must be a non-negative integer'),
];

const getStatsValidation = [
  query('start_date').optional().isISO8601().withMessage('Invalid start date'),
  query('end_date').optional().isISO8601().withMessage('Invalid end date'),
];

// Routes
router.get('/', categoryController.getAll.bind(categoryController));

router.get('/:id',
  commonValidators.uuid('id'),
  validateRequest,
  categoryController.getById.bind(categoryController)
);

router.post('/',
  createCategoryValidation,
  validateRequest,
  categoryController.create.bind(categoryController)
);

router.put('/reorder',
  reorderValidation,
  validateRequest,
  categoryController.reorder.bind(categoryController)
);

router.put('/:id',
  commonValidators.uuid('id'),
  updateCategoryValidation,
  validateRequest,
  categoryController.update.bind(categoryController)
);

router.delete('/:id',
  commonValidators.uuid('id'),
  validateRequest,
  categoryController.delete.bind(categoryController)
);

router.get('/:id/stats',
  commonValidators.uuid('id'),
  getStatsValidation,
  validateRequest,
  categoryController.getStats.bind(categoryController)
);

export default router;
