/**
 * Report Routes
 * Defines API endpoints for report operations
 */
import { Router } from 'express';
import reportController from '../controllers/reportController.js';
import { validateRequest } from '../middleware/validate.js';
import { query } from 'express-validator';

const router = Router();

// Validation chains
const monthlyReportValidation = [
  query('year').optional().isInt({ min: 2000, max: 2100 }),
  query('month').optional().isInt({ min: 1, max: 12 }),
];

const yearlyReportValidation = [
  query('year').optional().isInt({ min: 2000, max: 2100 }),
];

const categoryAnalysisValidation = [
  query('category_id').optional().isUUID(),
  query('start_date').optional().isISO8601(),
  query('end_date').optional().isISO8601(),
];

const cashFlowValidation = [
  query('start_date').optional().isISO8601(),
  query('end_date').optional().isISO8601(),
  query('group_by').optional().isIn(['day', 'week', 'month', 'year']),
];

const trendsValidation = [
  query('months').optional().isInt({ min: 1, max: 24 }),
];

// Routes
// Main dashboard endpoint
router.get('/dashboard',
  reportController.getDashboard.bind(reportController)
);

// Backward compatible alias for frontend
router.get('/summary',
  reportController.getDashboard.bind(reportController)
);

router.get('/monthly',
  monthlyReportValidation,
  validateRequest,
  reportController.getMonthly.bind(reportController)
);

router.get('/yearly',
  yearlyReportValidation,
  validateRequest,
  reportController.getYearly.bind(reportController)
);

router.get('/category',
  categoryAnalysisValidation,
  validateRequest,
  reportController.getCategoryAnalysis.bind(reportController)
);

// Backward compatible alias for frontend
router.get('/spending',
  categoryAnalysisValidation,
  validateRequest,
  reportController.getCategoryAnalysis.bind(reportController)
);

router.get('/cashflow',
  cashFlowValidation,
  validateRequest,
  reportController.getCashFlow.bind(reportController)
);

// Backward compatible alias for frontend
router.get('/income-vs-expense',
  cashFlowValidation,
  validateRequest,
  reportController.getCashFlow.bind(reportController)
);

router.get('/trends',
  trendsValidation,
  validateRequest,
  reportController.getTrends.bind(reportController)
);

router.get('/net-worth',
  reportController.getNetWorth.bind(reportController)
);

export default router;
