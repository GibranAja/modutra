/**
 * Recurring Controller
 * Handles HTTP requests for recurring transaction operations
 */
import recurringService from '../services/recurringService.js';
import { sendSuccess, sendCreated } from '../utils/response.js';

class RecurringController {
  /**
   * GET /api/recurring
   */
  async getAll(req, res, next) {
    try {
      const { include_inactive } = req.query;
      const recurring = await recurringService.getAll({
        includeInactive: include_inactive === 'true',
      });
      sendSuccess(res, recurring);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/recurring/:id
   */
  async getById(req, res, next) {
    try {
      const recurring = await recurringService.getById(req.params.id);
      sendSuccess(res, recurring);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/recurring
   */
  async create(req, res, next) {
    try {
      const recurring = await recurringService.create(req.body);
      sendCreated(res, recurring);
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/recurring/:id
   */
  async update(req, res, next) {
    try {
      const recurring = await recurringService.update(req.params.id, req.body);
      sendSuccess(res, recurring);
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/recurring/:id
   */
  async delete(req, res, next) {
    try {
      await recurringService.delete(req.params.id);
      sendSuccess(res, { message: 'Recurring transaction deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/recurring/process
   */
  async processDue(req, res, next) {
    try {
      const result = await recurringService.processDue();
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/recurring/due
   */
  async getDue(req, res, next) {
    try {
      const recurring = await recurringService.getDue();
      sendSuccess(res, recurring);
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/recurring/:id/skip
   */
  async skipNext(req, res, next) {
    try {
      const recurring = await recurringService.skipNext(req.params.id);
      sendSuccess(res, recurring);
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/recurring/:id/pause
   */
  async togglePause(req, res, next) {
    try {
      const recurring = await recurringService.togglePause(req.params.id);
      sendSuccess(res, recurring);
    } catch (error) {
      next(error);
    }
  }
}

export default new RecurringController();
