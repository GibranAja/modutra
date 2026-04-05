/**
 * Recurring Transaction Service
 * Handles recurring transaction templates and generation
 */
import { query, transaction } from '../database/connection.js';
import { ApiError, NotFoundError } from '../utils/errors.js';
import { generateId, parseNumber, parseBoolean, nullIfUndefined } from '../utils/helpers.js';
import transactionService from './transactionService.js';
import { addDays, addWeeks, addMonths, addYears, format, parseISO, isAfter, startOfDay } from 'date-fns';

class RecurringService {
  /**
   * Create a new recurring transaction
   */
  async create(data) {
    const {
      name,
      type,
      amount,
      description,
      account_id,
      category_id,
      to_account_id,
      frequency,
      interval_value = 1,
      start_date,
      end_date = null,
      day_of_week,
      day_of_month,
      month_of_year,
      auto_create = true,
      remind_days_before = 0,
    } = data;

    // Use name or description as the recurring transaction name
    const recurringName = name || description;

    if (!recurringName || recurringName.trim() === '') {
      throw ApiError.badRequest('Please enter a name or description for this recurring transaction');
    }
    if (!type || !['income', 'expense', 'transfer'].includes(type)) {
      throw ApiError.badRequest('Please select a transaction type (income, expense, or transfer)');
    }
    if (!amount || parseNumber(amount, 0) <= 0) {
      throw ApiError.badRequest('Please enter an amount greater than 0');
    }
    if (!account_id) {
      throw ApiError.badRequest('Please select an account');
    }
    if (!frequency) {
      throw ApiError.badRequest('Please select a frequency');
    }
    if (!start_date) {
      throw ApiError.badRequest('Please select a start date');
    }

    // Verify account
    const accountCheck = await query(`SELECT id FROM accounts WHERE id = ?`, [account_id]);
    if (accountCheck.length === 0) {
      throw ApiError.badRequest('The selected account was not found. Please select a valid account.');
    }

    const id = generateId();

    // Format dates to YYYY-MM-DD for MySQL DATE columns
    const formattedStartDate = format(parseISO(start_date), 'yyyy-MM-dd');
    const formattedEndDate = end_date ? format(parseISO(end_date), 'yyyy-MM-dd') : null;

    const nextOccurrence = this.calculateNextOccurrence(
      parseISO(start_date),
      frequency,
      interval_value,
      { day_of_week, day_of_month, month_of_year }
    );

    await query(`
      INSERT INTO recurring_transactions (
        id, name, type, amount, description,
        account_id, category_id, to_account_id,
        frequency, interval_value,
        start_date, end_date, next_occurrence,
        day_of_week, day_of_month, month_of_year,
        auto_create, remind_days_before
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      id, recurringName.trim(), type, parseNumber(amount, 0), nullIfUndefined(description),
      account_id, nullIfUndefined(category_id), nullIfUndefined(to_account_id),
      frequency, interval_value,
      formattedStartDate, nullIfUndefined(formattedEndDate), format(nextOccurrence, 'yyyy-MM-dd'),
      nullIfUndefined(day_of_week), nullIfUndefined(day_of_month), nullIfUndefined(month_of_year),
      parseBoolean(auto_create, true), remind_days_before,
    ]);

    return this.findById(id);
  }

  /**
   * Calculate next occurrence date
   */
  calculateNextOccurrence(fromDate, frequency, interval, options = {}) {
    let next = startOfDay(fromDate);

    switch (frequency) {
      case 'daily':
        next = addDays(next, interval);
        break;
      case 'weekly':
        next = addWeeks(next, interval);
        if (options.day_of_week !== undefined && options.day_of_week !== null) {
          while (next.getDay() !== options.day_of_week) {
            next = addDays(next, 1);
          }
        }
        break;
      case 'biweekly':
        next = addWeeks(next, 2 * interval);
        break;
      case 'monthly':
        next = addMonths(next, interval);
        if (options.day_of_month) {
          next.setDate(Math.min(options.day_of_month, this.getDaysInMonth(next)));
        }
        break;
      case 'quarterly':
        next = addMonths(next, 3 * interval);
        break;
      case 'yearly':
        next = addYears(next, interval);
        if (options.month_of_year) next.setMonth(options.month_of_year - 1);
        if (options.day_of_month) {
          next.setDate(Math.min(options.day_of_month, this.getDaysInMonth(next)));
        }
        break;
      default:
        next = addMonths(next, interval);
    }

    return next;
  }

  getDaysInMonth(date) {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  }

  /**
   * Find recurring transaction by ID
   */
  async findById(id) {
    if (!id) throw ApiError.badRequest('Recurring transaction ID is required');

    const results = await query(`
      SELECT r.*,
        a.name as account_name,
        c.name as category_name, c.icon as category_icon,
        ta.name as to_account_name
      FROM recurring_transactions r
      LEFT JOIN accounts a ON r.account_id = a.id
      LEFT JOIN categories c ON r.category_id = c.id
      LEFT JOIN accounts ta ON r.to_account_id = ta.id
      WHERE r.id = ?
    `, [id]);

    if (results.length === 0) throw new NotFoundError('Recurring transaction', id);

    return this.formatRecurring(results[0]);
  }

  /**
   * Get all recurring transactions
   */
  async findAll(filters = {}) {
    const { is_active, type } = filters;

    let sql = `
      SELECT r.*,
        a.name as account_name,
        c.name as category_name, c.icon as category_icon,
        ta.name as to_account_name
      FROM recurring_transactions r
      LEFT JOIN accounts a ON r.account_id = a.id
      LEFT JOIN categories c ON r.category_id = c.id
      LEFT JOIN accounts ta ON r.to_account_id = ta.id
      WHERE 1=1
    `;
    const params = [];

    if (is_active !== undefined && is_active !== '') {
      sql += ` AND r.is_active = ?`;
      params.push(parseBoolean(is_active, true));
    }
    if (type) {
      sql += ` AND r.type = ?`;
      params.push(type);
    }

    sql += ` ORDER BY r.next_occurrence ASC`;

    const results = await query(sql, params);
    return results.map(r => this.formatRecurring(r));
  }

  /**
   * Get upcoming recurring transactions
   */
  async getUpcoming(days = 7) {
    const today = format(new Date(), 'yyyy-MM-dd');
    const futureDate = format(addDays(new Date(), days), 'yyyy-MM-dd');

    const results = await query(`
      SELECT r.*,
        a.name as account_name,
        c.name as category_name, c.icon as category_icon
      FROM recurring_transactions r
      LEFT JOIN accounts a ON r.account_id = a.id
      LEFT JOIN categories c ON r.category_id = c.id
      WHERE r.is_active = TRUE
        AND r.next_occurrence >= ?
        AND r.next_occurrence <= ?
        AND (r.end_date IS NULL OR r.end_date >= ?)
      ORDER BY r.next_occurrence ASC
    `, [today, futureDate, today]);

    return results.map(r => this.formatRecurring(r));
  }

  /**
   * Process due recurring transactions
   */
  async processDueTransactions() {
    const today = format(new Date(), 'yyyy-MM-dd');

    const dueRecurring = await query(`
      SELECT * FROM recurring_transactions
      WHERE is_active = TRUE
        AND auto_create = TRUE
        AND next_occurrence <= ?
        AND (end_date IS NULL OR end_date >= ?)
    `, [today, today]);

    const created = [];

    for (const recurring of dueRecurring) {
      try {
        const tx = await transactionService.create({
          type: recurring.type,
          amount: recurring.amount,
          description: recurring.description || recurring.name,
          account_id: recurring.account_id,
          category_id: recurring.category_id,
          to_account_id: recurring.to_account_id,
          transaction_date: recurring.next_occurrence,
          recurring_id: recurring.id,
        });

        const nextOccurrence = this.calculateNextOccurrence(
          parseISO(recurring.next_occurrence),
          recurring.frequency,
          recurring.interval_value,
          {
            day_of_week: recurring.day_of_week,
            day_of_month: recurring.day_of_month,
            month_of_year: recurring.month_of_year,
          }
        );

        const shouldDeactivate = recurring.end_date && isAfter(nextOccurrence, parseISO(recurring.end_date));

        await query(`
          UPDATE recurring_transactions SET
            next_occurrence = ?,
            last_generated = ?,
            total_generated = total_generated + 1,
            total_amount_generated = total_amount_generated + ?,
            is_active = ?,
            updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `, [
          shouldDeactivate ? recurring.next_occurrence : format(nextOccurrence, 'yyyy-MM-dd'),
          today,
          recurring.amount,
          !shouldDeactivate,
          recurring.id,
        ]);

        created.push(tx);
      } catch (error) {
        console.error(`Error processing recurring ${recurring.id}:`, error.message);
      }
    }

    return { processed: created.length, transactions: created };
  }

  /**
   * Skip next occurrence
   */
  async skipNext(id) {
    const recurring = await this.findById(id);

    const nextOccurrence = this.calculateNextOccurrence(
      parseISO(recurring.nextOccurrence),
      recurring.frequency,
      recurring.intervalValue,
      {
        day_of_week: recurring.dayOfWeek,
        day_of_month: recurring.dayOfMonth,
        month_of_year: recurring.monthOfYear,
      }
    );

    await query(`
      UPDATE recurring_transactions SET
        next_occurrence = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [format(nextOccurrence, 'yyyy-MM-dd'), id]);

    return this.findById(id);
  }

  /**
   * Update recurring transaction
   */
  async update(id, data) {
    const existing = await this.findById(id);

    const {
      name,
      amount = existing.amount,
      description,
      category_id = existing.category?.id,
      frequency = existing.frequency,
      interval_value = existing.intervalValue,
      start_date = existing.startDate,
      end_date = existing.endDate,
      auto_create = existing.autoCreate,
      remind_days_before = existing.remindDaysBefore,
      is_active = existing.isActive,
    } = data;

    // Use name or description, falling back to existing name
    const recurringName = name || description || existing.name;

    // Format dates to YYYY-MM-DD for MySQL DATE columns
    const formattedStartDate = start_date ? format(parseISO(start_date), 'yyyy-MM-dd') : existing.startDate;
    const formattedEndDate = end_date ? format(parseISO(end_date), 'yyyy-MM-dd') : null;

    await query(`
      UPDATE recurring_transactions SET
        name = ?, amount = ?, description = ?,
        category_id = ?, frequency = ?, interval_value = ?,
        start_date = ?, end_date = ?, auto_create = ?, remind_days_before = ?,
        is_active = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [
      recurringName.trim(), parseNumber(amount, 0), nullIfUndefined(description || existing.description),
      nullIfUndefined(category_id), frequency, interval_value,
      formattedStartDate, nullIfUndefined(formattedEndDate), parseBoolean(auto_create, true), remind_days_before,
      parseBoolean(is_active, true), id,
    ]);

    return this.findById(id);
  }

  /**
   * Delete recurring transaction
   */
  async delete(id) {
    await this.findById(id);
    await query(`DELETE FROM recurring_transactions WHERE id = ?`, [id]);
    return { success: true, message: 'Recurring transaction deleted successfully' };
  }

  /**
   * Format recurring transaction for API response
   */
  formatRecurring(r) {
    return {
      id: r.id,
      name: r.name,
      type: r.type,
      amount: parseNumber(r.amount, 0),
      description: r.description,
      account: { id: r.account_id, name: r.account_name },
      category: r.category_id ? { id: r.category_id, name: r.category_name, icon: r.category_icon } : null,
      toAccount: r.to_account_id ? { id: r.to_account_id, name: r.to_account_name } : null,
      frequency: r.frequency,
      intervalValue: r.interval_value,
      startDate: r.start_date,
      endDate: r.end_date,
      nextOccurrence: r.next_occurrence,
      lastGenerated: r.last_generated,
      dayOfWeek: r.day_of_week,
      dayOfMonth: r.day_of_month,
      monthOfYear: r.month_of_year,
      isActive: Boolean(r.is_active),
      autoCreate: Boolean(r.auto_create),
      remindDaysBefore: r.remind_days_before,
      stats: {
        totalGenerated: r.total_generated,
        totalAmountGenerated: parseNumber(r.total_amount_generated, 0),
      },
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  // Alias methods for controller compatibility
  async getAll(filters) { return this.findAll(filters); }
  async getById(id) { return this.findById(id); }
  async processDue() { return this.processDueTransactions(); }
  async getDue() { return this.getUpcoming(); }
  async togglePause(id) {
    const r = await this.findById(id);
    return this.update(id, { is_active: !r.isActive });
  }
}

export default new RecurringService();
