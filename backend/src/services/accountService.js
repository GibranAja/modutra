/**
 * Account Service
 * Handles financial account management with proper error handling
 */
import { query, transaction } from '../database/connection.js';
import { ApiError, NotFoundError, ConflictError } from '../utils/errors.js';
import { generateId, parseNumber, parseBoolean, nullIfUndefined } from '../utils/helpers.js';
import { DEFAULTS } from '../config/constants.js';

class AccountService {
  /**
   * Create a new account
   */
  async create(data) {
    const id = generateId();
    const {
      name,
      description = null,
      type = 'bank',
      currency = DEFAULTS.CURRENCY,
      initial_balance = 0,
      color = DEFAULTS.COLOR,
      icon = DEFAULTS.ACCOUNT_ICON,
      notes = null,
    } = data;

    if (!name || name.trim() === '') {
      throw ApiError.badRequest('Account name is required');
    }

    const maxOrderResult = await query(
      `SELECT COALESCE(MAX(display_order), 0) as max_order FROM accounts`
    );
    const displayOrder = (maxOrderResult[0]?.max_order || 0) + 1;
    const initialBalanceNum = parseNumber(initial_balance, 0);

    await query(`
      INSERT INTO accounts (
        id, name, description, type, currency, initial_balance, current_balance,
        color, icon, display_order, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      id, name.trim(), description ? description.trim() : null, type, currency,
      initialBalanceNum, initialBalanceNum, color, icon, displayOrder, nullIfUndefined(notes),
    ]);

    return this.findById(id);
  }

  /**
   * Find account by ID
   */
  async findById(id) {
    if (!id) throw ApiError.badRequest('Account ID is required');

    const results = await query(`SELECT * FROM accounts WHERE id = ?`, [id]);
    if (results.length === 0) throw new NotFoundError('Account', id);

    return this.formatAccount(results[0]);
  }

  /**
   * Get all accounts with optional filters
   */
  async findAll(filters = {}) {
    const { is_active, type } = filters;

    let sql = `
      SELECT a.*,
        (SELECT COUNT(*) FROM transactions t WHERE t.account_id = a.id) as transaction_count
      FROM accounts a
      WHERE 1=1
    `;
    const params = [];

    if (is_active !== undefined && is_active !== '') {
      sql += ` AND a.is_active = ?`;
      params.push(parseBoolean(is_active, true));
    }

    if (type && type.trim() !== '') {
      sql += ` AND a.type = ?`;
      params.push(type);
    }

    sql += ` ORDER BY a.display_order ASC, a.name ASC`;

    const results = await query(sql, params);
    return results.map(account => this.formatAccount(account));
  }

  /**
   * Get total balance across all active accounts
   */
  async getTotalBalance() {
    const result = await query(`
      SELECT
        COALESCE(SUM(CASE WHEN is_active = TRUE THEN current_balance ELSE 0 END), 0) as total_balance,
        COALESCE(SUM(CASE WHEN type = 'savings' AND is_active = TRUE THEN current_balance ELSE 0 END), 0) as savings_balance,
        COUNT(CASE WHEN is_active = TRUE THEN 1 END) as active_count
      FROM accounts
    `);

    const row = result[0] || {};
    return {
      totalBalance: parseNumber(row.total_balance, 0),
      savingsBalance: parseNumber(row.savings_balance, 0),
      activeAccountCount: row.active_count || 0,
    };
  }

  /**
   * Update an account
   */
  async update(id, data) {
    const existing = await this.findById(id);

    const {
      name = existing.name,
      description = existing.description,
      type = existing.type,
      color = existing.color,
      icon = existing.icon,
      notes = existing.notes,
      is_active = existing.isActive,
      display_order = existing.displayOrder,
      current_balance,
    } = data;

    if (name !== undefined && name.trim() === '') {
      throw ApiError.badRequest('Account name cannot be empty');
    }

    // Build dynamic update query
    let sql = `
      UPDATE accounts SET
        name = ?, description = ?, type = ?, color = ?, icon = ?,
        notes = ?, is_active = ?, display_order = ?,
        updated_at = CURRENT_TIMESTAMP
    `;
    const params = [
      name.trim(), description ? description.trim() : null, type, color, icon,
      nullIfUndefined(notes), parseBoolean(is_active, true), display_order,
    ];

    // Allow updating current_balance if provided
    if (current_balance !== undefined && current_balance !== null) {
      sql = `
        UPDATE accounts SET
          name = ?, description = ?, type = ?, color = ?, icon = ?,
          notes = ?, is_active = ?, display_order = ?,
          current_balance = ?,
          updated_at = CURRENT_TIMESTAMP
      `;
      params.push(parseNumber(current_balance, existing.currentBalance));
    }

    sql += ` WHERE id = ?`;
    params.push(id);

    await query(sql, params);

    return this.findById(id);
  }

  /**
   * Recalculate account balance from transactions
   */
  async recalculateBalance(id) {
    const account = await this.findById(id);

    const result = await query(`
      SELECT
        COALESCE(SUM(CASE WHEN type = 'income' AND is_pending = FALSE THEN amount ELSE 0 END), 0) as total_income,
        COALESCE(SUM(CASE WHEN type = 'expense' AND is_pending = FALSE THEN amount ELSE 0 END), 0) as total_expense,
        COALESCE(SUM(CASE WHEN type = 'transfer' AND is_pending = FALSE THEN amount ELSE 0 END), 0) as total_transfer_out
      FROM transactions
      WHERE account_id = ?
    `, [id]);

    const transferInResult = await query(`
      SELECT COALESCE(SUM(amount), 0) as total_transfer_in
      FROM transactions
      WHERE to_account_id = ? AND type = 'transfer' AND is_pending = FALSE
    `, [id]);

    const stats = result[0] || {};
    const transferIn = transferInResult[0]?.total_transfer_in || 0;

    const calculatedBalance =
      account.initialBalance +
      parseNumber(stats.total_income, 0) -
      parseNumber(stats.total_expense, 0) -
      parseNumber(stats.total_transfer_out, 0) +
      parseNumber(transferIn, 0);

    await query(`
      UPDATE accounts SET current_balance = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [calculatedBalance, id]);

    return this.findById(id);
  }

  /**
   * Delete an account
   */
  async delete(id) {
    await this.findById(id);

    const usageResult = await query(`
      SELECT COUNT(*) as count FROM transactions WHERE account_id = ? OR to_account_id = ?
    `, [id, id]);

    if (usageResult[0]?.count > 0) {
      throw new ConflictError(
        `Cannot delete account with ${usageResult[0].count} transaction(s). Please delete or reassign transactions first.`
      );
    }

    const recurringResult = await query(`
      SELECT COUNT(*) as count FROM recurring_transactions WHERE account_id = ? OR to_account_id = ?
    `, [id, id]);

    if (recurringResult[0]?.count > 0) {
      throw new ConflictError(
        `Cannot delete account with ${recurringResult[0].count} recurring transaction(s). Please delete them first.`
      );
    }

    await query(`DELETE FROM accounts WHERE id = ?`, [id]);
    return { success: true, message: 'Account deleted successfully' };
  }

  /**
   * Reorder accounts
   */
  async reorder(orderedIds) {
    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      throw ApiError.badRequest('orderedIds must be a non-empty array');
    }

    await transaction(async ({ query: txQuery }) => {
      for (let i = 0; i < orderedIds.length; i++) {
        await txQuery(`
          UPDATE accounts SET display_order = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `, [i + 1, orderedIds[i]]);
      }
    });

    return this.findAll();
  }

  /**
   * Update account balance directly
   */
  async updateBalance(id, amount) {
    await this.findById(id);

    const newBalance = parseNumber(amount, 0);

    await query(`
      UPDATE accounts SET current_balance = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [newBalance, id]);

    return this.findById(id);
  }

  /**
   * Format account for API response
   */
  formatAccount(account) {
    return {
      id: account.id,
      name: account.name,
      description: account.description || null,
      type: account.type,
      currency: account.currency,
      initialBalance: parseNumber(account.initial_balance, 0),
      currentBalance: parseNumber(account.current_balance, 0),
      color: account.color,
      icon: account.icon,
      isActive: Boolean(account.is_active),
      displayOrder: account.display_order,
      notes: account.notes,
      transactionCount: account.transaction_count || 0,
      createdAt: account.created_at,
      updatedAt: account.updated_at,
    };
  }

  // Alias methods for controller compatibility
  async getAll(filters) { return this.findAll(filters); }
  async getById(id) { return this.findById(id); }
  async getSummary(id) {
    const account = await this.findById(id);
    return {
      ...account,
      summary: {
        totalIncome: 0,
        totalExpense: 0,
        transactionCount: account.transactionCount,
      },
    };
  }
}

export default new AccountService();
