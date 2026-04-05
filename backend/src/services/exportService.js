/**
 * Export Service
 * Handles data export in various formats
 */
import { Parser } from 'json2csv';
import { query } from '../database/connection.js';
import { parseNumber } from '../utils/helpers.js';
import { format, endOfMonth } from 'date-fns';

class ExportService {
  /**
   * Export transactions to CSV
   */
  async exportTransactionsCSV(filters = {}) {
    const { start_date, end_date, account_id, category_id, type } = filters;

    let sql = `
      SELECT
        t.transaction_date as 'Date',
        t.type as 'Type',
        c.name as 'Category',
        a.name as 'Account',
        t.amount as 'Amount',
        t.description as 'Description',
        t.notes as 'Notes',
        CASE WHEN t.is_reconciled THEN 'Yes' ELSE 'No' END as 'Reconciled'
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      LEFT JOIN accounts a ON t.account_id = a.id
      WHERE 1=1
    `;
    const params = [];

    if (start_date) { sql += ` AND t.transaction_date >= ?`; params.push(start_date); }
    if (end_date) { sql += ` AND t.transaction_date <= ?`; params.push(end_date); }
    if (account_id) { sql += ` AND t.account_id = ?`; params.push(account_id); }
    if (category_id) { sql += ` AND t.category_id = ?`; params.push(category_id); }
    if (type) { sql += ` AND t.type = ?`; params.push(type); }

    sql += ` ORDER BY t.transaction_date DESC, t.created_at DESC`;

    const data = await query(sql, params);

    if (data.length === 0) return { csv: '', count: 0 };

    const parser = new Parser();
    const csv = parser.parse(data);

    return { csv, count: data.length };
  }

  /**
   * Export transactions to JSON
   */
  async exportTransactionsJSON(filters = {}) {
    const { start_date, end_date, account_id, category_id, type } = filters;

    let sql = `
      SELECT t.id, t.transaction_date, t.type, t.amount, t.description, t.notes,
        c.id as category_id, c.name as category_name,
        a.id as account_id, a.name as account_name,
        t.is_reconciled, t.is_pending, t.created_at
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      LEFT JOIN accounts a ON t.account_id = a.id
      WHERE 1=1
    `;
    const params = [];

    if (start_date) { sql += ` AND t.transaction_date >= ?`; params.push(start_date); }
    if (end_date) { sql += ` AND t.transaction_date <= ?`; params.push(end_date); }
    if (account_id) { sql += ` AND t.account_id = ?`; params.push(account_id); }
    if (category_id) { sql += ` AND t.category_id = ?`; params.push(category_id); }
    if (type) { sql += ` AND t.type = ?`; params.push(type); }

    sql += ` ORDER BY t.transaction_date DESC`;

    const data = await query(sql, params);

    return {
      exportDate: new Date().toISOString(),
      count: data.length,
      transactions: data.map(t => ({
        id: t.id,
        date: t.transaction_date,
        type: t.type,
        amount: parseNumber(t.amount, 0),
        description: t.description,
        notes: t.notes,
        category: t.category_id ? { id: t.category_id, name: t.category_name } : null,
        account: { id: t.account_id, name: t.account_name },
        isReconciled: Boolean(t.is_reconciled),
        isPending: Boolean(t.is_pending),
        createdAt: t.created_at,
      })),
    };
  }

  /**
   * Export monthly report to CSV
   */
  async exportMonthlyReportCSV(year, month) {
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const endDate = format(endOfMonth(new Date(year, month - 1, 1)), 'yyyy-MM-dd');

    // Summary
    const summaryResult = await query(`
      SELECT
        SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
        SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expenses
      FROM transactions
      WHERE transaction_date >= ? AND transaction_date <= ?
    `, [startDate, endDate]);

    const summary = summaryResult[0] || { income: 0, expenses: 0 };

    // Category breakdown
    const categories = await query(`
      SELECT c.name as 'Category', t.type as 'Type', SUM(t.amount) as 'Total', COUNT(*) as 'Count'
      FROM transactions t
      JOIN categories c ON t.category_id = c.id
      WHERE t.transaction_date >= ? AND t.transaction_date <= ?
      GROUP BY c.id, t.type
      ORDER BY t.type, Total DESC
    `, [startDate, endDate]);

    // Transactions
    const transactions = await query(`
      SELECT t.transaction_date as 'Date', t.type as 'Type', c.name as 'Category',
        a.name as 'Account', t.amount as 'Amount', t.description as 'Description'
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      LEFT JOIN accounts a ON t.account_id = a.id
      WHERE t.transaction_date >= ? AND t.transaction_date <= ?
      ORDER BY t.transaction_date, t.created_at
    `, [startDate, endDate]);

    // Build report
    const lines = [
      `Monthly Report - ${format(new Date(year, month - 1), 'MMMM yyyy')}`,
      '',
      'SUMMARY',
      `Total Income,${summary.income}`,
      `Total Expenses,${summary.expenses}`,
      `Net Income,${parseNumber(summary.income, 0) - parseNumber(summary.expenses, 0)}`,
      '',
      'CATEGORY BREAKDOWN',
    ];

    if (categories.length > 0) {
      const categoryParser = new Parser();
      lines.push(categoryParser.parse(categories));
    }

    lines.push('', 'TRANSACTIONS');
    if (transactions.length > 0) {
      const txParser = new Parser();
      lines.push(txParser.parse(transactions));
    }

    return { csv: lines.join('\n'), summary };
  }

  /**
   * Export all data for backup
   */
  async exportFullBackup() {
    const [accounts, categories, transactions, budgets, recurring, settings, tags] = await Promise.all([
      query(`SELECT * FROM accounts`),
      query(`SELECT * FROM categories`),
      query(`SELECT * FROM transactions`),
      query(`SELECT * FROM budgets`),
      query(`SELECT * FROM recurring_transactions`),
      query(`SELECT * FROM settings`),
      query(`SELECT * FROM tags`),
    ]);

    return {
      version: '1.0',
      exportDate: new Date().toISOString(),
      data: {
        accounts: accounts.map(a => ({
          ...a,
          initial_balance: parseNumber(a.initial_balance, 0),
          current_balance: parseNumber(a.current_balance, 0),
        })),
        categories,
        transactions: transactions.map(t => ({
          ...t,
          amount: parseNumber(t.amount, 0),
          balance_after: t.balance_after ? parseNumber(t.balance_after, 0) : null,
        })),
        budgets: budgets.map(b => ({
          ...b,
          amount: parseNumber(b.amount, 0),
          rollover_amount: parseNumber(b.rollover_amount, 0),
        })),
        recurring: recurring.map(r => ({
          ...r,
          amount: parseNumber(r.amount, 0),
          total_amount_generated: parseNumber(r.total_amount_generated, 0),
        })),
        settings,
        tags,
      },
      counts: {
        accounts: accounts.length,
        categories: categories.length,
        transactions: transactions.length,
        budgets: budgets.length,
        recurring: recurring.length,
        settings: settings.length,
        tags: tags.length,
      },
    };
  }
}

export default new ExportService();
