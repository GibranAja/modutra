/**
 * Settings Controller
 * Handles HTTP requests for settings operations
 */
import settingsService from '../services/settingsService.js';
import { sendSuccess, sendCreated } from '../utils/response.js';

class SettingsController {
  /**
   * GET /api/settings
   */
  async getAll(req, res, next) {
    try {
      const settings = await settingsService.getAll();
      sendSuccess(res, settings);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/settings/:key
   */
  async getByKey(req, res, next) {
    try {
      const setting = await settingsService.getByKey(req.params.key);
      sendSuccess(res, setting);
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/settings/:key
   */
  async update(req, res, next) {
    try {
      const setting = await settingsService.update(req.params.key, req.body.value);
      sendSuccess(res, setting);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/settings
   */
  async create(req, res, next) {
    try {
      const setting = await settingsService.create(req.body);
      sendCreated(res, setting);
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/settings/:key
   */
  async delete(req, res, next) {
    try {
      await settingsService.delete(req.params.key);
      sendSuccess(res, { message: 'Setting deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/settings/bulk
   */
  async bulkUpdate(req, res, next) {
    try {
      const settings = await settingsService.bulkUpdate(req.body.settings);
      sendSuccess(res, settings);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/settings/reset
   */
  async reset(req, res, next) {
    try {
      await settingsService.reset();
      const settings = await settingsService.getAll();
      sendSuccess(res, settings);
    } catch (error) {
      next(error);
    }
  }
}

export default new SettingsController();
