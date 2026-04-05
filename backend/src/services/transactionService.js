/**
 * Transaction Service
 * Handles all transaction-related business logic with proper error handling
 */
import { query, transaction } from '../database/connection.js';
import { ApiError, NotFoundError } from '../utils/errors.js';
import { generateId, parseNumber, parseBoolean, nullIfUndefined, safeJsonParse, safeJsonStringify } from '../utils/helpers.js';
import { TRANSACTION_SORT_COLUMNS, SORT_DIRECTIONS } from '../config/constants.js';
import { format, parseISO } from 'date-fns';

class TransactionService {
  /**
   * Create a new transaction with balance update
   */
  async create(data) {
    const {
      type,
      amount,
      description,
      notes,
      account_id,
      category_id,
      to_account_id,
      transaction_date,
      transaction_time,
      tags,
      is_pending = false,
      recurring_id,
    } = data;

    // Validate required fields
    if (!type || !['income', 'expense', 'transfer'].includes(type)) {
      throw ApiError.badRequest('Transaction type must be income, expense, or transfer');
    }
    if (!amount || parseNumber(amount, 0) <= 0) {
      throw ApiError.badRequest('Amount must be a positive number');
    }
    if (!account_id) {
      throw ApiError.badRequest('Account ID is required');
    }
    if (!transaction_date) {
      throw ApiError.badRequest('Transaction date is required');
    }
    if (type === 'transfer' && !to_account_id) {
      throw ApiError.badRequest('Destination account is required for transfers');
    }

    // Verify account exists
    const accountCheck = await query(`SELECT id FROM accounts WHERE id = ?`, [account_id]);
    if (accountCheck.length === 0) {
      throw ApiError.badRequest('Account not found');
    }

    // Verify destination account for transfers
    if (to_account_id) {
      const toAccountCheck = await query(`SELECT id FROM accounts WHERE id = ?`, [to_account_id]);
      if (toAccountCheck.length === 0) {
        throw ApiError.badRequest('Destination account not found');
      }
    }

    // Verify category if provided
    if (category_id) {
      const categoryCheck = await query(`SELECT id FROM categories WHERE id = ?`, [category_id]);
      if (categoryCheck.length === 0) {
        throw ApiError.badRequest('Category not found');
      }
    }

    return await transaction(async ({ query: txQuery }) => {
      const id = generateId();
      const amountNum = parseNumber(amount, 0);
      const isPendingBool = parseBoolean(is_pending, false);

      await txQuery(`
        INSERT INTO transactions (
          id, type, amount, description, notes,
          account_id, category_id, to_account_id,
          transaction_date, transaction_time,
          tags, is_pending, recurring_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        id, type, amountNum,
        nullIfUndefined(description),
        nullIfUndefined(notes),
        account_id,
        nullIfUndefined(category_id),
        nullIfUndefined(to_account_id),
        transaction_date,
        nullIfUndefined(transaction_time),
        safeJsonStringify(tags),
        isPendingBool,
        nullIfUndefined(recurring_id),
      ]);

      // Update account balance if not pending
      if (!isPendingBool) {
        await this.updateAccountBalance(txQuery, account_id, type, amountNum, to_account_id);
      }

      // Update running balance
      await this.updateRunningBalance(txQuery, id, account_id);

      // Invalidate monthly summary
      try {
        const date = parseISO(transaction_date);
        await this.invalidateMonthlySummary(txQuery, account_id, date.getFullYear(), date.getMonth() + 1);
      } catch (e) {
        // Ignore date parsing errors for summary invalidation
      }

      return id;
    }).then(id => this.findById(id));
  }

  /**
   * Update account balance based on transaction type
   */
  async updateAccountBalance(txQuery, accountId, type, amount, toAccountId = null) {
    const amountNum = parseNumber(amount, 0);

    if (type === 'income') {
      await txQuery(`UPDATE accounts SET current_balance = current_balance + ? WHERE id = ?`, [amountNum, accountId]);
    } else if (type === 'expense') {
      await txQuery(`UPDATE accounts SET current_balance = current_balance - ? WHERE id = ?`, [amountNum, accountId]);
    } else if (type === 'transfer' && toAccountId) {
      await txQuery(`UPDATE accounts SET current_balance = current_balance - ? WHERE id = ?`, [amountNum, accountId]);
      await txQuery(`UPDATE accounts SET current_balance = current_balance + ? WHERE id = ?`, [amountNum, toAccountId]);
    }
  }

  /**
   * Update running balance for transactions
   */
  async updateRunningBalance(txQuery, transactionId, accountId) {
    const transactions = await txQuery(`
      SELECT id FROM transactions WHERE account_id = ?
      ORDER BY transaction_date ASC, created_at ASC
    `, [accountId]);

    const accountResult = await txQuery(`SELECT initial_balance FROM accounts WHERE id = ?`, [accountId]);
    let runningBalance = parseNumber(accountResult[0]?.initial_balance, 0);

    for (const tx of transactions) {
      const txDataResult = await txQuery(`SELECT type, amount, is_pending FROM transactions WHERE id = ?`, [tx.id]);
      const txData = txDataResult[0];

      if (txData && !txData.is_pending) {
        const amt = parseNumber(txData.amount, 0);
        if (txData.type === 'income') {
          runningBalance += amt;
        } else if (txData.type === 'expense' || txData.type === 'transfer') {
          runningBalance -= amt;
        }
      }

      await txQuery(`UPDATE transactions SET balance_after = ? WHERE id = ?`, [runningBalance, tx.id]);
    }
  }

  /**
   * Invalidate monthly summary for recalculation
   */
  async invalidateMonthlySummary(txQuery, accountId, year, month) {
    await txQuery(`
      DELETE FROM monthly_summaries
      WHERE account_id = ? AND summary_year = ? AND summary_month = ?
    `, [accountId, year, month]);
  }

  /**
   * Find transaction by ID
   */
  async findById(id) {
    if (!id) throw ApiError.badRequest('Transaction ID is required');

    const results = await query(`
      SELECT
        t.*,
        a.name as account_name, a.color as account_color,
        c.name as category_name, c.icon as category_icon, c.color as category_color,
        ta.name as to_account_name
      FROM transactions t
      LEFT JOIN accounts a ON t.account_id = a.id
      LEFT JOIN categories c ON t.category_id = c.id
      LEFT JOIN accounts ta ON t.to_account_id = ta.id
      WHERE t.id = ?
    `, [id]);

    if (results.length === 0) throw new NotFoundError('Transaction', id);

    return this.formatTransaction(results[0]);
  }

  /**
   * Get all transactions with filters
   */
  async findAll(filters = {}) {
    const {
      account_id,
      category_id,
      type,
      start_date,
      end_date,
      search,
      is_reconciled,
      limit = 50,
      offset = 0,
      sort_by = 'transaction_date',
      sort_order = 'DESC',
    } = filters;

    let sql = `
      SELECT
        t.*,
        a.name as account_name, a.color as account_color,
        c.name as category_name, c.icon as category_icon, c.color as category_color,
        ta.name as to_account_name
      FROM transactions t
      LEFT JOIN accounts a ON t.account_id = a.id
      LEFT JOIN categories c ON t.category_id = c.id
      LEFT JOIN accounts ta ON t.to_account_id = ta.id
      WHERE 1=1
    `;
    const params = [];

    if (account_id) {
      sql += ` AND t.account_id = ?`;
      params.push(account_id);
    }
    if (category_id) {
      sql += ` AND t.category_id = ?`;
      params.push(category_id);
    }
    if (type) {
      sql += ` AND t.type = ?`;
      params.push(type);
    }
    if (start_date) {
      sql += ` AND t.transaction_date >= ?`;
      params.push(start_date);
    }
    if (end_date) {
      sql += ` AND t.transaction_date <= ?`;
      params.push(end_date);
    }
    if (search) {
      sql += ` AND (t.description LIKE ? OR t.notes LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }
    if (is_reconciled !== undefined && is_reconciled !== '') {
      sql += ` AND t.is_reconciled = ?`;
      params.push(parseBoolean(is_reconciled, false));
    }

    // Validate and apply sorting
    const sortColumn = TRANSACTION_SORT_COLUMNS.includes(sort_by) ? sort_by : 'transaction_date';
    const sortDirection = sort_order?.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    sql += ` ORDER BY t.${sortColumn} ${sortDirection}, t.created_at DESC`;
    sql += ` LIMIT ? OFFSET ?`;
    params.push(parseInt(limit, 10), parseInt(offset, 10));

    const results = await query(sql, params);

    // Get total count
    let countSql = `SELECT COUNT(*) as total FROM transactions t WHERE 1=1`;
    const countParams = [];

    if (account_id) { countSql += ` AND t.account_id = ?`; countParams.push(account_id); }
    if (category_id) { countSql += ` AND t.category_id = ?`; countParams.push(category_id); }
    if (type) { countSql += ` AND t.type = ?`; countParams.push(type); }
    if (start_date) { countSql += ` AND t.transaction_date >= ?`; countParams.push(start_date); }
    if (end_date) { countSql += ` AND t.transaction_date <= ?`; countParams.push(end_date); }
    if (search) { countSql += ` AND (t.description LIKE ? OR t.notes LIKE ?)`; countParams.push(`%${search}%`, `%${search}%`); }

    const countResult = await query(countSql, countParams);

    return {
      data: results.map(tx => this.formatTransaction(tx)),
      pagination: {
        total: countResult[0]?.total || 0,
        limit: parseInt(limit, 10),
        offset: parseInt(offset, 10),
        hasMore: parseInt(offset, 10) + results.length < (countResult[0]?.total || 0),
      },
    };
  }

  /**
   * Update a transaction
   */
  async update(id, data) {
    const existing = await this.findById(id);

    return await transaction(async ({ query: txQuery }) => {
      // Reverse old transaction effect
      if (!existing.isPending) {
        const reverseType = existing.type === 'income' ? 'expense' :
                          existing.type === 'expense' ? 'income' : 'transfer';
        await this.updateAccountBalance(
          txQuery, existing.account.id, reverseType, existing.amount,
          existing.type === 'transfer' ? existing.toAccount?.id : null
        );
      }

      const {
        type = existing.type,
        amount = existing.amount,
        description = existing.description,
        notes = existing.notes,
        account_id = existing.account.id,
        category_id = existing.category?.id,
        to_account_id = existing.toAccount?.id,
        transaction_date = existing.transactionDate,
        transaction_time = existing.transactionTime,
        tags = existing.tags,
        is_pending = existing.isPending,
        is_reconciled = existing.isReconciled,
      } = data;

      const amountNum = parseNumber(amount, 0);
      const isPendingBool = parseBoolean(is_pending, false);
      const isReconciledBool = parseBoolean(is_reconciled, false);

      await txQuery(`
        UPDATE transactions SET
          type = ?, amount = ?, description = ?, notes = ?,
          account_id = ?, category_id = ?, to_account_id = ?,
          transaction_date = ?, transaction_time = ?,
          tags = ?, is_pending = ?, is_reconciled = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [
        type, amountNum, nullIfUndefined(description), nullIfUndefined(notes),
        account_id, nullIfUndefined(category_id), nullIfUndefined(to_account_id),
        transaction_date, nullIfUndefined(transaction_time),
        safeJsonStringify(tags), isPendingBool, isReconciledBool, id,
      ]);

      // Apply new transaction effect
      if (!isPendingBool) {
        await this.updateAccountBalance(txQuery, account_id, type, amountNum, to_account_id);
      }

      await this.updateRunningBalance(txQuery, id, account_id);

      return id;
    }).then(() => this.findById(id));
  }

  /**
   * Delete a transaction
   */
  async delete(id) {
    const existing = await this.findById(id);

    return await transaction(async ({ query: txQuery }) => {
      // Reverse transaction effect
      if (!existing.isPending) {
        const reverseType = existing.type === 'income' ? 'expense' :
                          existing.type === 'expense' ? 'income' : 'transfer';
        await this.updateAccountBalance(
          txQuery, existing.account.id, reverseType, existing.amount,
          existing.type === 'transfer' ? existing.toAccount?.id : null
        );
      }

      await txQuery(`DELETE FROM transactions WHERE id = ?`, [id]);
      await this.updateRunningBalance(txQuery, null, existing.account.id);

      return { success: true, message: 'Transaction deleted successfully' };
    });
  }

  /**
   * Format transaction for API response
   */
  formatTransaction(tx) {
    return {
      id: tx.id,
      type: tx.type,
      amount: parseNumber(tx.amount, 0),
      description: tx.description,
      notes: tx.notes,
      account: {
        id: tx.account_id,
        name: tx.account_name,
        color: tx.account_color,
      },
      category: tx.category_id ? {
        id: tx.category_id,
        name: tx.category_name,
        icon: tx.category_icon,
        color: tx.category_color,
      } : null,
      toAccount: tx.to_account_id ? {
        id: tx.to_account_id,
        name: tx.to_account_name,
      } : null,
      transactionDate: tx.transaction_date,
      transactionTime: tx.transaction_time,
      balanceAfter: tx.balance_after ? parseNumber(tx.balance_after, 0) : null,
      tags: safeJsonParse(tx.tags, []),
      isReconciled: Boolean(tx.is_reconciled),
      isPending: Boolean(tx.is_pending),
      recurringId: tx.recurring_id,
      createdAt: tx.created_at,
      updatedAt: tx.updated_at,
    };
  }

  // Alias methods for controller compatibility
  async getAll(filters) { return this.findAll(filters); }
  async getById(id) { return this.findById(id); }
  async getRecent(limit = 10) {
    return this.findAll({ limit, page: 1 }).then(r => r.data);
  }
  async toggleReconcile(id) {
    const tx = await this.findById(id);
    return this.update(id, { is_reconciled: !tx.isReconciled });
  }
  async bulkCreate(transactions) {
    const results = [];
    for (const tx of transactions) {
      results.push(await this.create(tx));
    }
    return results;
  }
  async bulkDelete(ids) {
    let count = 0;
    for (const id of ids) {
      await this.delete(id);
      count++;
    }
    return count;
  }
}

export default new TransactionService();
