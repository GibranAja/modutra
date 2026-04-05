/**
 * Export Routes
 * Defines API endpoints for data export operations
 */
import { Router } from 'express';
import exportController from '../controllers/exportController.js';
import { validateRequest } from '../middleware/validate.js';
import { query } from 'express-validator';

const router = Router();

// Validation chains
const exportTransactionsValidation = [
  query('start_date').optional().isISO8601(),
  query('end_date').optional().isISO8601(),
  query('account_id').optional().isUUID(),
  query('category_id').optional().isUUID(),
  query('type').optional().isIn(['income', 'expense', 'transfer']),
];

const monthlyReportValidation = [
  query('year').optional().isInt({ min: 2000, max: 2100 }),
  query('month').optional().isInt({ min: 1, max: 12 }),
];

// Routes
router.get('/formats',
  exportController.getFormats.bind(exportController)
);

// Legacy routes for backward compatibility with frontend
router.get('/csv',
  exportTransactionsValidation,
  validateRequest,
  exportController.exportTransactionsCSV.bind(exportController)
);

router.get('/json',
  exportTransactionsValidation,
  validateRequest,
  exportController.exportTransactionsJSON.bind(exportController)
);

// New structured routes
router.get('/transactions/csv',
  exportTransactionsValidation,
  validateRequest,
  exportController.exportTransactionsCSV.bind(exportController)
);

router.get('/transactions/json',
  exportTransactionsValidation,
  validateRequest,
  exportController.exportTransactionsJSON.bind(exportController)
);

router.get('/report/monthly',
  monthlyReportValidation,
  validateRequest,
  exportController.exportMonthlyReport.bind(exportController)
);

router.get('/backup',
  exportController.exportBackup.bind(exportController)
);

export default router;
