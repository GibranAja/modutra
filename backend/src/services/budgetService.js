/**
 * Budget Service
 * Handles budget management and overspending alerts
 */
import { query, transaction } from '../database/connection.js';
import { ApiError, NotFoundError, ConflictError } from '../utils/errors.js';
import { generateId, parseNumber, parseBoolean, nullIfUndefined, getMonthRange, calculatePercentage } from '../utils/helpers.js';
import { DEFAULTS } from '../config/constants.js';
import { startOfMonth, endOfMonth, startOfYear, endOfYear, format, parseISO, differenceInDays } from 'date-fns';

class BudgetService {
  /**
   * Create a new budget
   */
  async create(data) {
    const {
      category_id,
      amount,
      period_type = 'monthly',
      budget_month,
      budget_year,
      start_date,
      end_date,
      warning_threshold = DEFAULTS.WARNING_THRESHOLD,
      critical_threshold = DEFAULTS.CRITICAL_THRESHOLD,
      allow_rollover = false,
      notes,
    } = data;

    if (!category_id) throw ApiError.badRequest('Category ID is required');
    if (!amount || parseNumber(amount, 0) <= 0) throw ApiError.badRequest('Amount must be a positive number');
    if (!budget_year) throw ApiError.badRequest('Budget year is required');

    // Verify category exists
    const categoryCheck = await query(`SELECT id FROM categories WHERE id = ?`, [category_id]);
    if (categoryCheck.length === 0) throw ApiError.badRequest('Category not found');

    // Check for existing budget
    const existing = await query(`
      SELECT id FROM budgets
      WHERE category_id = ? AND budget_year = ?
        AND (budget_month = ? OR budget_month IS NULL)
        AND is_active = TRUE
    `, [category_id, budget_year, budget_month]);

    if (existing.length > 0) {
      throw new ConflictError('A budget already exists for this category and period');
    }

    const id = generateId();
    await query(`
      INSERT INTO budgets (
        id, category_id, amount, period_type,
        budget_month, budget_year, start_date, end_date,
        warning_threshold, critical_threshold, allow_rollover, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      id, category_id, parseNumber(amount, 0), period_type,
      budget_month || null, budget_year,
      nullIfUndefined(start_date), nullIfUndefined(end_date),
      warning_threshold, critical_threshold,
      parseBoolean(allow_rollover, false), nullIfUndefined(notes),
    ]);

    return this.findById(id);
  }

  /**
   * Find budget by ID with spending calculation
   */
  async findById(id) {
    if (!id) throw ApiError.badRequest('Budget ID is required');

    const results = await query(`
      SELECT b.*, c.name as category_name, c.icon as category_icon, c.color as category_color
      FROM budgets b
      LEFT JOIN categories c ON b.category_id = c.id
      WHERE b.id = ?
    `, [id]);

    if (results.length === 0) throw new NotFoundError('Budget', id);

    const budget = results[0];
    const spending = await this.calculateSpending(budget);
    return this.formatBudget(budget, spending);
  }

  /**
   * Calculate spending for a budget period
   */
  async calculateSpending(budget) {
    let startDate, endDate;

    if (budget.period_type === 'monthly' && budget.budget_month) {
      const date = new Date(budget.budget_year, budget.budget_month - 1, 1);
      startDate = startOfMonth(date);
      endDate = endOfMonth(date);
    } else if (budget.period_type === 'yearly') {
      startDate = startOfYear(new Date(budget.budget_year, 0, 1));
      endDate = endOfYear(new Date(budget.budget_year, 11, 31));
    } else if (budget.period_type === 'custom' && budget.start_date && budget.end_date) {
      startDate = parseISO(budget.start_date);
      endDate = parseISO(budget.end_date);
    } else {
      startDate = startOfMonth(new Date());
      endDate = endOfMonth(new Date());
    }

    const result = await query(`
      SELECT
        COALESCE(SUM(amount), 0) as total_spent,
        COUNT(*) as transaction_count
      FROM transactions
      WHERE category_id = ?
        AND type = 'expense'
        AND transaction_date >= ?
        AND transaction_date <= ?
        AND is_pending = FALSE
    `, [budget.category_id, format(startDate, 'yyyy-MM-dd'), format(endDate, 'yyyy-MM-dd')]);

    const spent = parseNumber(result[0]?.total_spent, 0);
    const budgetAmount = parseNumber(budget.amount, 0) + parseNumber(budget.rollover_amount, 0);
    const remaining = budgetAmount - spent;
    const percentage = calculatePercentage(spent, budgetAmount);

    const today = new Date();
    const daysRemaining = Math.max(0, differenceInDays(endDate, today) + 1);
    const dailyAllowance = daysRemaining > 0 ? Math.max(0, remaining / daysRemaining) : 0;

    return {
      spent,
      remaining,
      percentage,
      transactionCount: result[0]?.transaction_count || 0,
      startDate: format(startDate, 'yyyy-MM-dd'),
      endDate: format(endDate, 'yyyy-MM-dd'),
      daysRemaining,
      dailyAllowance,
    };
  }

  /**
   * Get all budgets with spending for a period
   */
  async findAll(filters = {}) {
    const { year, month, category_id, is_active } = filters;

    let sql = `
      SELECT b.*, c.name as category_name, c.icon as category_icon, c.color as category_color
      FROM budgets b
      LEFT JOIN categories c ON b.category_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (year) {
      sql += ` AND b.budget_year = ?`;
      params.push(year);
    }
    if (month) {
      sql += ` AND (b.budget_month = ? OR b.budget_month IS NULL)`;
      params.push(month);
    }
    if (category_id) {
      sql += ` AND b.category_id = ?`;
      params.push(category_id);
    }
    if (is_active !== undefined && is_active !== '') {
      sql += ` AND b.is_active = ?`;
      params.push(parseBoolean(is_active, true));
    }

    sql += ` ORDER BY c.name ASC`;

    const results = await query(sql, params);

    return Promise.all(
      results.map(async (budget) => {
        const spending = await this.calculateSpending(budget);
        return this.formatBudget(budget, spending);
      })
    );
  }

  /**
   * Get budget summary for a month
   */
  async getMonthlySummary(year, month) {
    const budgets = await this.findAll({ year, month });

    const summary = {
      totalBudgeted: 0,
      totalSpent: 0,
      totalRemaining: 0,
      budgetCount: budgets.length,
      overBudgetCount: 0,
      warningCount: 0,
      healthyCount: 0,
      budgets,
    };

    for (const budget of budgets) {
      summary.totalBudgeted += budget.amount;
      summary.totalSpent += budget.spending.spent;
      summary.totalRemaining += budget.spending.remaining;

      if (budget.spending.percentage >= 100) {
        summary.overBudgetCount++;
      } else if (budget.spending.percentage >= budget.warningThreshold) {
        summary.warningCount++;
      } else {
        summary.healthyCount++;
      }
    }

    summary.overallPercentage = summary.totalBudgeted > 0
      ? Math.round((summary.totalSpent / summary.totalBudgeted) * 100)
      : 0;

    return summary;
  }

  /**
   * Check and create budget alerts
   */
  async checkAlerts() {
    const currentDate = new Date();
    const budgets = await this.findAll({
      year: currentDate.getFullYear(),
      month: currentDate.getMonth() + 1
    });
    const alerts = [];

    for (const budget of budgets) {
      const { percentage } = budget.spending;

      if (percentage >= 100) {
        const alert = await this.createAlert(budget.id, 'exceeded', percentage, budget.spending.spent, budget.amount);
        if (alert) alerts.push(alert);
      } else if (percentage >= budget.criticalThreshold) {
        const alert = await this.createAlert(budget.id, 'critical', percentage, budget.spending.spent, budget.amount);
        if (alert) alerts.push(alert);
      } else if (percentage >= budget.warningThreshold) {
        const alert = await this.createAlert(budget.id, 'warning', percentage, budget.spending.spent, budget.amount);
        if (alert) alerts.push(alert);
      }
    }

    return alerts;
  }

  /**
   * Create a budget alert
   */
  async createAlert(budgetId, alertType, percentage, amountUsed, budgetAmount) {
    // Check if similar alert exists today
    const existing = await query(`
      SELECT id FROM budget_alerts
      WHERE budget_id = ? AND alert_type = ? AND is_dismissed = FALSE
      AND DATE(triggered_at) = CURDATE()
    `, [budgetId, alertType]);

    if (existing.length > 0) return null;

    const id = generateId();
    const messages = {
      warning: `Budget is at ${percentage.toFixed(1)}% - approaching limit`,
      critical: `Budget is at ${percentage.toFixed(1)}% - almost depleted!`,
      exceeded: `Budget exceeded! Currently at ${percentage.toFixed(1)}%`,
    };

    await query(`
      INSERT INTO budget_alerts (id, budget_id, alert_type, percentage_used, amount_used, budget_amount, message)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [id, budgetId, alertType, percentage, amountUsed, budgetAmount, messages[alertType]]);

    return { id, budgetId, alertType, percentage, message: messages[alertType] };
  }

  /**
   * Get active alerts
   */
  async getActiveAlerts() {
    const results = await query(`
      SELECT ba.*, b.category_id, c.name as category_name, c.icon as category_icon
      FROM budget_alerts ba
      JOIN budgets b ON ba.budget_id = b.id
      LEFT JOIN categories c ON b.category_id = c.id
      WHERE ba.is_dismissed = FALSE
      ORDER BY ba.triggered_at DESC
    `);

    return results.map(alert => ({
      id: alert.id,
      budgetId: alert.budget_id,
      alertType: alert.alert_type,
      percentageUsed: parseNumber(alert.percentage_used, 0),
      amountUsed: parseNumber(alert.amount_used, 0),
      budgetAmount: parseNumber(alert.budget_amount, 0),
      message: alert.message,
      category: {
        id: alert.category_id,
        name: alert.category_name,
        icon: alert.category_icon,
      },
      triggeredAt: alert.triggered_at,
    }));
  }

  /**
   * Dismiss an alert
   */
  async dismissAlert(id) {
    await query(`
      UPDATE budget_alerts
      SET is_dismissed = TRUE, dismissed_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [id]);
    return { success: true };
  }

  /**
   * Update a budget
   */
  async update(id, data) {
    const existing = await this.findById(id);

    const {
      amount = existing.amount,
      warning_threshold = existing.warningThreshold,
      critical_threshold = existing.criticalThreshold,
      allow_rollover = existing.allowRollover,
      notes = existing.notes,
      is_active = existing.isActive,
    } = data;

    await query(`
      UPDATE budgets SET
        amount = ?, warning_threshold = ?, critical_threshold = ?,
        allow_rollover = ?, notes = ?, is_active = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [
      parseNumber(amount, 0), warning_threshold, critical_threshold,
      parseBoolean(allow_rollover, false), nullIfUndefined(notes),
      parseBoolean(is_active, true), id,
    ]);

    return this.findById(id);
  }

  /**
   * Delete a budget
   */
  async delete(id) {
    await this.findById(id);
    await query(`DELETE FROM budget_alerts WHERE budget_id = ?`, [id]);
    await query(`DELETE FROM budgets WHERE id = ?`, [id]);
    return { success: true, message: 'Budget deleted successfully' };
  }

  /**
   * Format budget for API response
   */
  formatBudget(budget, spending) {
    return {
      id: budget.id,
      category: {
        id: budget.category_id,
        name: budget.category_name,
        icon: budget.category_icon,
        color: budget.category_color,
      },
      amount: parseNumber(budget.amount, 0),
      periodType: budget.period_type,
      budgetMonth: budget.budget_month,
      budgetYear: budget.budget_year,
      startDate: budget.start_date,
      endDate: budget.end_date,
      warningThreshold: budget.warning_threshold,
      criticalThreshold: budget.critical_threshold,
      allowRollover: Boolean(budget.allow_rollover),
      rolloverAmount: parseNumber(budget.rollover_amount, 0),
      notes: budget.notes,
      isActive: Boolean(budget.is_active),
      spending,
      createdAt: budget.created_at,
      updatedAt: budget.updated_at,
    };
  }

  // Alias methods for controller compatibility
  async getAll(filters) { return this.findAll(filters); }
  async getById(id) { return this.findById(id); }
  async getAlerts(budgetId) {
    const results = await query(`
      SELECT ba.*, c.name as category_name, c.icon as category_icon
      FROM budget_alerts ba
      JOIN budgets b ON ba.budget_id = b.id
      LEFT JOIN categories c ON b.category_id = c.id
      WHERE ba.budget_id = ? AND ba.is_dismissed = FALSE
      ORDER BY ba.triggered_at DESC
    `, [budgetId]);
    return results.map(a => ({
      id: a.id,
      alertType: a.alert_type,
      percentageUsed: parseNumber(a.percentage_used, 0),
      message: a.message,
      triggeredAt: a.triggered_at,
    }));
  }
  async getSummary(year, month) {
    const budgets = await this.findAll({ year, month });
    const totalBudget = budgets.reduce((sum, b) => sum + b.amount, 0);
    const totalSpent = budgets.reduce((sum, b) => sum + (b.spending?.spent || 0), 0);
    return {
      totalBudget,
      totalSpent,
      remaining: totalBudget - totalSpent,
      budgetCount: budgets.length,
      overBudgetCount: budgets.filter(b => b.spending?.isOverBudget).length,
      budgets,
    };
  }
  async processRollover(id) {
    const budget = await this.findById(id);
    if (!budget.allowRollover) {
      throw ApiError.badRequest('This budget does not allow rollover');
    }
    const remaining = budget.amount - (budget.spending?.spent || 0);
    await query(`UPDATE budgets SET rollover_amount = ? WHERE id = ?`, [remaining > 0 ? remaining : 0, id]);
    return this.findById(id);
  }
}

export default new BudgetService();
