/**
 * Transaction Controller
 * Handles HTTP requests for transaction operations
 */
import transactionService from '../services/transactionService.js';
import { sendSuccess, sendCreated, paginatedResponse } from '../utils/response.js';
import { parseNumber, parseBoolean } from '../utils/helpers.js';

class TransactionController {
  /**
   * GET /api/transactions
   */
  async getAll(req, res, next) {
    try {
      const {
        page, limit, account_id, category_id, type,
        start_date, end_date, search, is_reconciled, is_pending,
      } = req.query;

      const result = await transactionService.getAll({
        page: parseNumber(page, 1),
        limit: parseNumber(limit, 50),
        accountId: account_id,
        categoryId: category_id,
        type,
        startDate: start_date,
        endDate: end_date,
        search,
        isReconciled: is_reconciled !== undefined ? parseBoolean(is_reconciled) : undefined,
        isPending: is_pending !== undefined ? parseBoolean(is_pending) : undefined,
      });

      res.json(paginatedResponse(result.data, result.pagination));
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/transactions/:id
   */
  async getById(req, res, next) {
    try {
      const transaction = await transactionService.getById(req.params.id);
      sendSuccess(res, transaction);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/transactions
   */
  async create(req, res, next) {
    try {
      const transaction = await transactionService.create(req.body);
      sendCreated(res, transaction);
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/transactions/:id
   */
  async update(req, res, next) {
    try {
      const transaction = await transactionService.update(req.params.id, req.body);
      sendSuccess(res, transaction);
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/transactions/:id
   */
  async delete(req, res, next) {
    try {
      await transactionService.delete(req.params.id);
      sendSuccess(res, { message: 'Transaction deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/transactions/bulk
   */
  async bulkCreate(req, res, next) {
    try {
      const transactions = await transactionService.bulkCreate(req.body.transactions);
      sendCreated(res, transactions);
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/transactions/bulk
   */
  async bulkDelete(req, res, next) {
    try {
      const count = await transactionService.bulkDelete(req.body.ids);
      sendSuccess(res, { message: `${count} transactions deleted successfully`, count });
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/transactions/:id/reconcile
   */
  async toggleReconcile(req, res, next) {
    try {
      const transaction = await transactionService.toggleReconcile(req.params.id);
      sendSuccess(res, transaction);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/transactions/recent
   */
  async getRecent(req, res, next) {
    try {
      const limit = parseNumber(req.query.limit, 10);
      const transactions = await transactionService.getRecent(limit);
      sendSuccess(res, transactions);
    } catch (error) {
      next(error);
    }
  }
}

export default new TransactionController();
