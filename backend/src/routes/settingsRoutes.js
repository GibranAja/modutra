/**
 * Settings Routes
 * Defines API endpoints for settings operations
 */
import { Router } from 'express';
import settingsController from '../controllers/settingsController.js';
import { validateRequest } from '../middleware/validate.js';
import { body, param } from 'express-validator';

const router = Router();

// Validation chains
const keyValidation = [
  param('key').trim().notEmpty().isLength({ max: 100 }).withMessage('Valid setting key is required'),
];

const createSettingValidation = [
  body('key').trim().notEmpty().isLength({ max: 100 }).withMessage('Key is required'),
  body('value').notEmpty().withMessage('Value is required'),
  body('type').optional().isIn(['string', 'number', 'boolean', 'json']),
  body('description').optional().isString().isLength({ max: 500 }),
];

const updateSettingValidation = [
  body('value').notEmpty().withMessage('Value is required'),
];

const bulkUpdateValidation = [
  body('settings').isArray({ min: 1, max: 50 }).withMessage('Settings array is required'),
  body('settings.*.key').trim().notEmpty().isLength({ max: 100 }),
  body('settings.*.value').notEmpty(),
];

// Routes
router.get('/',
  settingsController.getAll.bind(settingsController)
);

// Backward compatible route for frontend - PUT /settings with full object
router.put('/',
  bulkUpdateValidation,
  validateRequest,
  settingsController.bulkUpdate.bind(settingsController)
);

router.get('/:key',
  keyValidation,
  validateRequest,
  settingsController.getByKey.bind(settingsController)
);

router.post('/',
  createSettingValidation,
  validateRequest,
  settingsController.create.bind(settingsController)
);

router.put('/bulk',
  bulkUpdateValidation,
  validateRequest,
  settingsController.bulkUpdate.bind(settingsController)
);

router.put('/:key',
  keyValidation,
  updateSettingValidation,
  validateRequest,
  settingsController.update.bind(settingsController)
);

router.delete('/:key',
  keyValidation,
  validateRequest,
  settingsController.delete.bind(settingsController)
);

router.post('/reset',
  settingsController.reset.bind(settingsController)
);

export default router;
