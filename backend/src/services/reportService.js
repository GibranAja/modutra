/**
 * Report Service
 * Handles financial reporting and analytics
 */
import { query } from '../database/connection.js';
import { parseNumber, getMonthRange, getYearRange } from '../utils/helpers.js';
import { startOfMonth, endOfMonth, startOfYear, endOfYear, format, eachDayOfInterval, parseISO, subMonths } from 'date-fns';

class ReportService {
  /**
   * Get dashboard overview data
   */
  async getDashboard() {
    const today = new Date();
    const { startDate, endDate } = getMonthRange(today.getFullYear(), today.getMonth() + 1);

    // Current month summary
    const monthSummaryResult = await query(`
      SELECT
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as expenses,
        COUNT(*) as transaction_count
      FROM transactions
      WHERE transaction_date >= ? AND transaction_date <= ? AND is_pending = FALSE
    `, [startDate, endDate]);

    const monthSummary = monthSummaryResult[0] || { income: 0, expenses: 0, transaction_count: 0 };

    // Total balance
    const balanceResult = await query(`
      SELECT COALESCE(SUM(current_balance), 0) as total_balance
      FROM accounts WHERE is_active = TRUE
    `);

    // Last month comparison
    const lastMonth = subMonths(today, 1);
    const lastMonthRange = getMonthRange(lastMonth.getFullYear(), lastMonth.getMonth() + 1);

    const lastMonthResult = await query(`
      SELECT
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as expenses
      FROM transactions
      WHERE transaction_date >= ? AND transaction_date <= ? AND is_pending = FALSE
    `, [lastMonthRange.startDate, lastMonthRange.endDate]);

    const lastMonthSummary = lastMonthResult[0] || { income: 0, expenses: 0 };

    // Recent transactions
    const recentTransactions = await query(`
      SELECT t.*, c.name as category_name, c.icon as category_icon, c.color as category_color, a.name as account_name
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      LEFT JOIN accounts a ON t.account_id = a.id
      WHERE t.is_pending = FALSE
      ORDER BY t.transaction_date DESC, t.created_at DESC
      LIMIT 5
    `);

    // Budget alerts
    const alerts = await query(`
      SELECT ba.*, c.name as category_name
      FROM budget_alerts ba
      JOIN budgets b ON ba.budget_id = b.id
      JOIN categories c ON b.category_id = c.id
      WHERE ba.is_dismissed = FALSE
      ORDER BY ba.triggered_at DESC
      LIMIT 5
    `);

    // Calculate trends
    const incomeChange = lastMonthSummary.income > 0
      ? ((monthSummary.income - lastMonthSummary.income) / lastMonthSummary.income * 100)
      : 0;
    const expenseChange = lastMonthSummary.expenses > 0
      ? ((monthSummary.expenses - lastMonthSummary.expenses) / lastMonthSummary.expenses * 100)
      : 0;

    return {
      overview: {
        totalBalance: parseNumber(balanceResult[0]?.total_balance, 0),
        monthlyIncome: parseNumber(monthSummary.income, 0),
        monthlyExpenses: parseNumber(monthSummary.expenses, 0),
        netIncome: parseNumber(monthSummary.income, 0) - parseNumber(monthSummary.expenses, 0),
        transactionCount: monthSummary.transaction_count || 0,
      },
      trends: {
        incomeChange: parseFloat(incomeChange.toFixed(1)),
        expenseChange: parseFloat(expenseChange.toFixed(1)),
      },
      recentTransactions: recentTransactions.map(tx => ({
        id: tx.id,
        type: tx.type,
        amount: parseNumber(tx.amount, 0),
        description: tx.description,
        category: tx.category_name,
        categoryIcon: tx.category_icon,
        categoryColor: tx.category_color,
        account: tx.account_name,
        date: tx.transaction_date,
      })),
      alerts: alerts.map(a => ({
        id: a.id,
        type: a.alert_type,
        category: a.category_name,
        message: a.message,
        percentage: parseNumber(a.percentage_used, 0),
      })),
    };
  }

  /**
   * Get monthly report
   */
  async getMonthlyReport(year, month) {
    const { startDate, endDate } = getMonthRange(year, month);

    // Summary
    const summaryResult = await query(`
      SELECT
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as total_income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as total_expenses,
        COUNT(CASE WHEN type = 'income' THEN 1 END) as income_count,
        COUNT(CASE WHEN type = 'expense' THEN 1 END) as expense_count
      FROM transactions
      WHERE transaction_date >= ? AND transaction_date <= ? AND is_pending = FALSE
    `, [startDate, endDate]);

    const summary = summaryResult[0] || {};

    // Daily breakdown
    const dailyData = await query(`
      SELECT
        DATE(transaction_date) as date,
        SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
        SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expenses
      FROM transactions
      WHERE transaction_date >= ? AND transaction_date <= ? AND is_pending = FALSE
      GROUP BY DATE(transaction_date)
      ORDER BY date
    `, [startDate, endDate]);

    // Category breakdown
    const categoryBreakdown = await query(`
      SELECT c.id, c.name, c.icon, c.color, t.type,
        COALESCE(SUM(t.amount), 0) as total, COUNT(*) as count
      FROM transactions t
      JOIN categories c ON t.category_id = c.id
      WHERE t.transaction_date >= ? AND t.transaction_date <= ? AND t.is_pending = FALSE
      GROUP BY c.id, t.type
      ORDER BY total DESC
    `, [startDate, endDate]);

    // Fill missing days
    const days = eachDayOfInterval({ start: parseISO(startDate), end: parseISO(endDate) });
    const dailyBreakdown = days.map(day => {
      const dateStr = format(day, 'yyyy-MM-dd');
      const found = dailyData.find(d => format(new Date(d.date), 'yyyy-MM-dd') === dateStr);
      return {
        date: dateStr,
        income: found ? parseNumber(found.income, 0) : 0,
        expenses: found ? parseNumber(found.expenses, 0) : 0,
      };
    });

    const totalIncome = parseNumber(summary.total_income, 0);
    const totalExpenses = parseNumber(summary.total_expenses, 0);

    return {
      period: { year, month, startDate, endDate },
      summary: {
        totalIncome,
        totalExpenses,
        netIncome: totalIncome - totalExpenses,
        incomeCount: summary.income_count || 0,
        expenseCount: summary.expense_count || 0,
        savingsRate: totalIncome > 0 ? parseFloat(((totalIncome - totalExpenses) / totalIncome * 100).toFixed(1)) : 0,
      },
      dailyBreakdown,
      categoryBreakdown: {
        income: categoryBreakdown.filter(c => c.type === 'income').map(c => ({
          id: c.id, name: c.name, icon: c.icon, color: c.color,
          total: parseNumber(c.total, 0), count: c.count,
        })),
        expenses: categoryBreakdown.filter(c => c.type === 'expense').map(c => ({
          id: c.id, name: c.name, icon: c.icon, color: c.color,
          total: parseNumber(c.total, 0), count: c.count,
        })),
      },
    };
  }

  /**
   * Get yearly report
   */
  async getYearlyReport(year) {
    const { startDate, endDate } = getYearRange(year);

    // Monthly breakdown
    const monthlyData = await query(`
      SELECT
        MONTH(transaction_date) as month,
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as expenses
      FROM transactions
      WHERE transaction_date >= ? AND transaction_date <= ? AND is_pending = FALSE
      GROUP BY MONTH(transaction_date)
      ORDER BY month
    `, [startDate, endDate]);

    // Summary
    const summaryResult = await query(`
      SELECT
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as total_income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as total_expenses,
        COALESCE(AVG(CASE WHEN type = 'expense' THEN amount END), 0) as avg_expense
      FROM transactions
      WHERE transaction_date >= ? AND transaction_date <= ? AND is_pending = FALSE
    `, [startDate, endDate]);

    const summary = summaryResult[0] || {};

    // Top expense categories
    const topCategories = await query(`
      SELECT c.id, c.name, c.icon, c.color, COALESCE(SUM(t.amount), 0) as total, COUNT(*) as count
      FROM transactions t
      JOIN categories c ON t.category_id = c.id
      WHERE t.transaction_date >= ? AND t.transaction_date <= ?
        AND t.type = 'expense' AND t.is_pending = FALSE
      GROUP BY c.id
      ORDER BY total DESC
      LIMIT 10
    `, [startDate, endDate]);

    // Fill missing months
    const monthlyBreakdown = Array.from({ length: 12 }, (_, i) => {
      const found = monthlyData.find(m => m.month === i + 1);
      return {
        month: i + 1,
        income: found ? parseNumber(found.income, 0) : 0,
        expenses: found ? parseNumber(found.expenses, 0) : 0,
      };
    });

    const totalIncome = parseNumber(summary.total_income, 0);
    const totalExpenses = parseNumber(summary.total_expenses, 0);

    return {
      period: { year, startDate, endDate },
      summary: {
        totalIncome,
        totalExpenses,
        netIncome: totalIncome - totalExpenses,
        averageMonthlyIncome: totalIncome / 12,
        averageMonthlyExpenses: totalExpenses / 12,
        averageExpenseAmount: parseNumber(summary.avg_expense, 0),
      },
      monthlyBreakdown,
      topCategories: topCategories.map(c => ({
        id: c.id, name: c.name, icon: c.icon, color: c.color,
        total: parseNumber(c.total, 0), count: c.count,
        percentage: totalExpenses > 0 ? parseFloat((c.total / totalExpenses * 100).toFixed(1)) : 0,
      })),
    };
  }

  /**
   * Get category analysis
   */
  async getCategoryAnalysis(categoryId, options = {}) {
    const { start_date, end_date } = options;
    const startDate = start_date || format(startOfMonth(new Date()), 'yyyy-MM-dd');
    const endDate = end_date || format(endOfMonth(new Date()), 'yyyy-MM-dd');

    if (!categoryId) {
      // Return overall category breakdown if no specific category
      const breakdown = await query(`
        SELECT c.id, c.name, c.icon, c.color, c.type,
          COALESCE(SUM(t.amount), 0) as total,
          COUNT(t.id) as count
        FROM categories c
        LEFT JOIN transactions t ON t.category_id = c.id
          AND t.transaction_date >= ? AND t.transaction_date <= ?
          AND t.is_pending = FALSE
        GROUP BY c.id
        ORDER BY total DESC
      `, [startDate, endDate]);

      return {
        startDate,
        endDate,
        categories: breakdown.map(c => ({
          id: c.id,
          name: c.name,
          icon: c.icon,
          color: c.color,
          type: c.type,
          total: parseNumber(c.total, 0),
          count: c.count,
        })),
      };
    }

    const transactions = await query(`
      SELECT t.*, a.name as account_name
      FROM transactions t
      LEFT JOIN accounts a ON t.account_id = a.id
      WHERE t.category_id = ? AND t.transaction_date >= ? AND t.transaction_date <= ? AND t.is_pending = FALSE
      ORDER BY t.transaction_date DESC
    `, [categoryId, startDate, endDate]);

    const statsResult = await query(`
      SELECT COUNT(*) as count, COALESCE(SUM(amount), 0) as total,
        COALESCE(AVG(amount), 0) as average, MIN(amount) as min, MAX(amount) as max
      FROM transactions
      WHERE category_id = ? AND transaction_date >= ? AND transaction_date <= ? AND is_pending = FALSE
    `, [categoryId, startDate, endDate]);

    const stats = statsResult[0] || {};

    const trend = await query(`
      SELECT DATE_FORMAT(transaction_date, '%Y-%m') as period, COALESCE(SUM(amount), 0) as total
      FROM transactions
      WHERE category_id = ? AND transaction_date >= ? AND transaction_date <= ? AND is_pending = FALSE
      GROUP BY DATE_FORMAT(transaction_date, '%Y-%m')
      ORDER BY period
    `, [categoryId, startDate, endDate]);

    return {
      stats: {
        count: stats.count || 0,
        total: parseNumber(stats.total, 0),
        average: parseNumber(stats.average, 0),
        min: stats.min ? parseNumber(stats.min, 0) : null,
        max: stats.max ? parseNumber(stats.max, 0) : null,
      },
      trend: trend.map(t => ({ period: t.period, total: parseNumber(t.total, 0) })),
      transactions: transactions.map(tx => ({
        id: tx.id,
        amount: parseNumber(tx.amount, 0),
        description: tx.description,
        date: tx.transaction_date,
        account: tx.account_name,
      })),
    };
  }

  /**
   * Get cash flow analysis
   */
  async getCashFlow(options = {}) {
    const { startDate, endDate, groupBy = 'month' } = options;
    const now = new Date();
    const start = startDate || format(startOfYear(now), 'yyyy-MM-dd');
    const end = endDate || format(endOfYear(now), 'yyyy-MM-dd');

    const groupFormat = groupBy === 'day' ? '%Y-%m-%d' : groupBy === 'week' ? '%Y-%u' : '%Y-%m';

    const data = await query(`
      SELECT DATE_FORMAT(transaction_date, '${groupFormat}') as period,
        SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as inflow,
        SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as outflow
      FROM transactions
      WHERE transaction_date >= ? AND transaction_date <= ? AND is_pending = FALSE
      GROUP BY DATE_FORMAT(transaction_date, '${groupFormat}')
      ORDER BY period
    `, [start, end]);

    let cumulativeFlow = 0;
    const cashFlow = data.map(d => {
      const inflow = parseNumber(d.inflow, 0);
      const outflow = parseNumber(d.outflow, 0);
      const netFlow = inflow - outflow;
      cumulativeFlow += netFlow;
      return { period: d.period, inflow, outflow, netFlow, cumulativeFlow };
    });

    return { startDate: start, endDate: end, groupBy, cashFlow };
  }

  /**
   * Get spending trends
   */
  async getTrends(months = 6) {
    const endDate = format(endOfMonth(new Date()), 'yyyy-MM-dd');
    const startDate = format(subMonths(startOfMonth(new Date()), months - 1), 'yyyy-MM-dd');

    const data = await query(`
      SELECT DATE_FORMAT(transaction_date, '%Y-%m') as period,
        SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
        SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expense
      FROM transactions
      WHERE transaction_date >= ? AND transaction_date <= ? AND is_pending = FALSE
      GROUP BY DATE_FORMAT(transaction_date, '%Y-%m')
      ORDER BY period
    `, [startDate, endDate]);

    return {
      months,
      trends: data.map(d => ({
        period: d.period,
        income: parseNumber(d.income, 0),
        expense: parseNumber(d.expense, 0),
        savings: parseNumber(d.income, 0) - parseNumber(d.expense, 0),
      })),
    };
  }

  /**
   * Get net worth summary
   */
  async getNetWorth() {
    const accounts = await query(`
      SELECT type, SUM(current_balance) as total
      FROM accounts
      WHERE is_active = TRUE
      GROUP BY type
    `);

    let assets = 0;
    let liabilities = 0;

    for (const acc of accounts) {
      const total = parseNumber(acc.total, 0);
      if (acc.type === 'credit_card') {
        liabilities += total;
      } else {
        assets += total;
      }
    }

    return {
      assets,
      liabilities,
      netWorth: assets - liabilities,
      accounts: accounts.map(a => ({
        type: a.type,
        total: parseNumber(a.total, 0),
      })),
    };
  }
}

export default new ReportService();
