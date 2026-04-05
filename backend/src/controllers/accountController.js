/**
 * Account Controller
 * Handles HTTP requests for account operations
 */
import accountService from '../services/accountService.js';
import { sendSuccess, sendCreated } from '../utils/response.js';

class AccountController {
  /**
   * GET /api/accounts
   */
  async getAll(req, res, next) {
    try {
      const { include_inactive } = req.query;
      const accounts = await accountService.getAll({ includeInactive: include_inactive === 'true' });
      sendSuccess(res, accounts);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/accounts/:id
   */
  async getById(req, res, next) {
    try {
      const account = await accountService.getById(req.params.id);
      sendSuccess(res, account);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/accounts
   */
  async create(req, res, next) {
    try {
      const account = await accountService.create(req.body);
      sendCreated(res, account);
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/accounts/:id
   */
  async update(req, res, next) {
    try {
      const account = await accountService.update(req.params.id, req.body);
      sendSuccess(res, account);
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/accounts/:id
   */
  async delete(req, res, next) {
    try {
      await accountService.delete(req.params.id);
      sendSuccess(res, { message: 'Account deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/accounts/:id/recalculate
   */
  async recalculateBalance(req, res, next) {
    try {
      const account = await accountService.recalculateBalance(req.params.id);
      sendSuccess(res, account);
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/accounts/reorder
   */
  async reorder(req, res, next) {
    try {
      await accountService.reorder(req.body.accounts);
      sendSuccess(res, { message: 'Accounts reordered successfully' });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/accounts/:id/summary
   */
  async getSummary(req, res, next) {
    try {
      const summary = await accountService.getSummary(req.params.id);
      sendSuccess(res, summary);
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /api/accounts/:id/balance
   * Update account balance directly (for manual adjustments)
   */
  async updateBalance(req, res, next) {
    try {
      const account = await accountService.updateBalance(req.params.id, req.body.amount);
      sendSuccess(res, account);
    } catch (error) {
      next(error);
    }
  }
}

export default new AccountController();
