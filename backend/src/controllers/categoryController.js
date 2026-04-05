/**
 * Category Controller
 * Handles HTTP requests for category operations
 */
import categoryService from '../services/categoryService.js';
import { sendSuccess, sendCreated } from '../utils/response.js';

class CategoryController {
  /**
   * GET /api/categories
   */
  async getAll(req, res, next) {
    try {
      const { type, include_inactive, flat } = req.query;
      const categories = await categoryService.getAll({
        type,
        includeInactive: include_inactive === 'true',
        flat: flat === 'true',
      });
      sendSuccess(res, categories);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/categories/:id
   */
  async getById(req, res, next) {
    try {
      const category = await categoryService.getById(req.params.id);
      sendSuccess(res, category);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/categories
   */
  async create(req, res, next) {
    try {
      const category = await categoryService.create(req.body);
      sendCreated(res, category);
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/categories/:id
   */
  async update(req, res, next) {
    try {
      const category = await categoryService.update(req.params.id, req.body);
      sendSuccess(res, category);
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/categories/:id
   */
  async delete(req, res, next) {
    try {
      await categoryService.delete(req.params.id);
      sendSuccess(res, { message: 'Category deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/categories/reorder
   */
  async reorder(req, res, next) {
    try {
      await categoryService.reorder(req.body.categories);
      sendSuccess(res, { message: 'Categories reordered successfully' });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/categories/:id/stats
   */
  async getStats(req, res, next) {
    try {
      const { start_date, end_date } = req.query;
      const stats = await categoryService.getStats(req.params.id, { start_date, end_date });
      sendSuccess(res, stats);
    } catch (error) {
      next(error);
    }
  }
}

export default new CategoryController();
