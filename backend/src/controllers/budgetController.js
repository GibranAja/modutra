/**
 * Budget Controller
 * Handles HTTP requests for budget operations
 */
import budgetService from '../services/budgetService.js';
import { sendSuccess, sendCreated } from '../utils/response.js';
import { parseNumber } from '../utils/helpers.js';

class BudgetController {
  /**
   * GET /api/budgets
   */
  async getAll(req, res, next) {
    try {
      const { include_inactive, year, month } = req.query;
      const budgets = await budgetService.getAll({
        includeInactive: include_inactive === 'true',
        year: parseNumber(year),
        month: parseNumber(month),
      });
      sendSuccess(res, budgets);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/budgets/:id
   */
  async getById(req, res, next) {
    try {
      const budget = await budgetService.getById(req.params.id);
      sendSuccess(res, budget);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/budgets
   */
  async create(req, res, next) {
    try {
      const budget = await budgetService.create(req.body);
      sendCreated(res, budget);
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/budgets/:id
   */
  async update(req, res, next) {
    try {
      const budget = await budgetService.update(req.params.id, req.body);
      sendSuccess(res, budget);
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/budgets/:id
   */
  async delete(req, res, next) {
    try {
      await budgetService.delete(req.params.id);
      sendSuccess(res, { message: 'Budget deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/budgets/summary
   */
  async getSummary(req, res, next) {
    try {
      const { year, month } = req.query;
      const summary = await budgetService.getSummary(parseNumber(year), parseNumber(month));
      sendSuccess(res, summary);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/budgets/:id/alerts
   */
  async getAlerts(req, res, next) {
    try {
      const alerts = await budgetService.getAlerts(req.params.id);
      sendSuccess(res, alerts);
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/budgets/:id/alerts/:alertId/dismiss
   */
  async dismissAlert(req, res, next) {
    try {
      await budgetService.dismissAlert(req.params.alertId);
      sendSuccess(res, { message: 'Alert dismissed successfully' });
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/budgets/:id/rollover
   */
  async processRollover(req, res, next) {
    try {
      const budget = await budgetService.processRollover(req.params.id);
      sendSuccess(res, budget);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/budgets/:id/progress
   */
  async getProgress(req, res, next) {
    try {
      const budget = await budgetService.getById(req.params.id);
      sendSuccess(res, {
        id: budget.id,
        amount: budget.amount,
        spent: budget.spent,
        remaining: budget.remaining,
        percentUsed: budget.percentUsed,
        isOverBudget: budget.isOverBudget,
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new BudgetController();
