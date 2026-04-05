/**
 * Settings Service
 * Handles application settings management
 */
import { query } from '../database/connection.js';
import { ApiError, NotFoundError } from '../utils/errors.js';
import { generateId } from '../utils/helpers.js';

class SettingsService {
  /**
   * Get all settings grouped by category
   */
  async getAll() {
    const results = await query(`SELECT * FROM settings ORDER BY category, setting_key`);

    const grouped = {};
    for (const setting of results) {
      if (!grouped[setting.category]) grouped[setting.category] = {};
      grouped[setting.category][setting.setting_key] = this.parseValue(setting);
    }

    return grouped;
  }

  /**
   * Get settings by category
   */
  async getByCategory(category) {
    if (!category) throw ApiError.badRequest('Category is required');

    const results = await query(`
      SELECT * FROM settings WHERE category = ? ORDER BY setting_key
    `, [category]);

    const settings = {};
    for (const setting of results) {
      settings[setting.setting_key] = this.parseValue(setting);
    }

    return settings;
  }

  /**
   * Get a single setting by key
   */
  async get(key) {
    if (!key) throw ApiError.badRequest('Setting key is required');

    const results = await query(`SELECT * FROM settings WHERE setting_key = ?`, [key]);
    if (results.length === 0) return null;

    return this.parseValue(results[0]);
  }

  /**
   * Update or create a setting
   */
  async set(key, value, options = {}) {
    if (!key) throw ApiError.badRequest('Setting key is required');

    const {
      type = this.detectType(value),
      category = 'general',
      description = null,
      force = false,
    } = options;

    const stringValue = this.stringifyValue(value, type);

    const existing = await query(`SELECT id, is_system FROM settings WHERE setting_key = ?`, [key]);

    if (existing.length > 0) {
      if (existing[0].is_system && !force) {
        throw ApiError.badRequest('Cannot modify system settings');
      }

      await query(`
        UPDATE settings SET setting_value = ?, setting_type = ?, updated_at = CURRENT_TIMESTAMP
        WHERE setting_key = ?
      `, [stringValue, type, key]);
    } else {
      await query(`
        INSERT INTO settings (id, setting_key, setting_value, setting_type, category, description)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [generateId(), key, stringValue, type, category, description]);
    }

    return this.get(key);
  }

  /**
   * Update multiple settings at once
   */
  async setMultiple(settings) {
    if (!settings || typeof settings !== 'object') {
      throw ApiError.badRequest('Settings must be an object');
    }

    const results = {};

    for (const [key, value] of Object.entries(settings)) {
      if (typeof value === 'object' && value !== null && !Array.isArray(value) && value.value !== undefined) {
        results[key] = await this.set(key, value.value, value);
      } else {
        results[key] = await this.set(key, value);
      }
    }

    return results;
  }

  /**
   * Delete a setting
   */
  async delete(key) {
    if (!key) throw ApiError.badRequest('Setting key is required');

    const existing = await query(`SELECT is_system FROM settings WHERE setting_key = ?`, [key]);

    if (existing.length === 0) throw new NotFoundError('Setting', key);
    if (existing[0].is_system) throw ApiError.badRequest('Cannot delete system settings');

    await query(`DELETE FROM settings WHERE setting_key = ?`, [key]);
    return { success: true };
  }

  /**
   * Reset all non-system settings to defaults
   */
  async resetToDefaults() {
    await query(`DELETE FROM settings WHERE is_system = FALSE`);
    return this.getAll();
  }

  /**
   * Parse setting value based on type
   */
  parseValue(setting) {
    const { setting_value, setting_type } = setting;

    switch (setting_type) {
      case 'number':
        return parseFloat(setting_value);
      case 'boolean':
        return setting_value === 'true' || setting_value === '1';
      case 'json':
        try {
          return JSON.parse(setting_value);
        } catch {
          return setting_value;
        }
      default:
        return setting_value;
    }
  }

  /**
   * Stringify value for storage
   */
  stringifyValue(value, type) {
    switch (type) {
      case 'json':
        return JSON.stringify(value);
      case 'boolean':
        return value ? 'true' : 'false';
      default:
        return String(value);
    }
  }

  /**
   * Detect value type
   */
  detectType(value) {
    if (typeof value === 'boolean') return 'boolean';
    if (typeof value === 'number') return 'number';
    if (typeof value === 'object') return 'json';
    return 'string';
  }

  // Alias methods for controller compatibility
  async getByKey(key) { return this.get(key); }
  async update(key, value) { return this.set(key, value); }
  async create(data) { return this.set(data.key, data.value, data); }
  async bulkUpdate(settings) {
    if (Array.isArray(settings)) {
      const results = {};
      for (const s of settings) {
        results[s.key] = await this.set(s.key, s.value, s);
      }
      return results;
    }
    return this.setMany(settings);
  }
  async reset() { return this.resetToDefaults(); }
}

export default new SettingsService();
