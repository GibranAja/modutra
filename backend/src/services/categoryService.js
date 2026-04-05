/**
 * Category Service
 * Handles category management with hierarchical support
 */
import { query } from '../database/connection.js';
import { ApiError, NotFoundError, ConflictError } from '../utils/errors.js';
import { generateId, parseNumber, parseBoolean, nullIfUndefined } from '../utils/helpers.js';
import { DEFAULTS } from '../config/constants.js';

class CategoryService {
  /**
   * Create a new category
   */
  async create(data) {
    const id = generateId();
    const {
      name,
      description = null,
      type,
      parent_id = null,
      icon = DEFAULTS.ICON,
      color = DEFAULTS.COLOR,
      display_order = 0,
    } = data;

    if (!name || name.trim() === '') {
      throw ApiError.badRequest('Category name is required');
    }

    if (!type || !['income', 'expense'].includes(type)) {
      throw ApiError.badRequest('Category type must be income or expense');
    }

    // Validate parent category if provided
    if (parent_id) {
      const parent = await this.findById(parent_id);
      if (parent.type !== type) {
        throw ApiError.badRequest('Parent category must be of the same type');
      }
    }

    await query(`
      INSERT INTO categories (id, name, description, type, parent_id, icon, color, display_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [id, name.trim(), description ? description.trim() : null, type, parent_id, icon, color, display_order]);

    return this.findById(id);
  }

  /**
   * Find category by ID
   */
  async findById(id) {
    if (!id) throw ApiError.badRequest('Category ID is required');

    const results = await query(`
      SELECT c.*, p.name as parent_name
      FROM categories c
      LEFT JOIN categories p ON c.parent_id = p.id
      WHERE c.id = ?
    `, [id]);

    if (results.length === 0) throw new NotFoundError('Category', id);

    return this.formatCategory(results[0]);
  }

  /**
   * Get all categories with optional filters
   */
  async findAll(filters = {}) {
    const { type, is_active, include_children = true } = filters;

    let sql = `
      SELECT c.*, p.name as parent_name,
        (SELECT COUNT(*) FROM transactions t WHERE t.category_id = c.id) as transaction_count
      FROM categories c
      LEFT JOIN categories p ON c.parent_id = p.id
      WHERE 1=1
    `;
    const params = [];

    if (type && type.trim() !== '') {
      sql += ` AND c.type = ?`;
      params.push(type);
    }

    if (is_active !== undefined && is_active !== '') {
      sql += ` AND c.is_active = ?`;
      params.push(parseBoolean(is_active, true));
    }

    if (!parseBoolean(include_children, true)) {
      sql += ` AND c.parent_id IS NULL`;
    }

    sql += ` ORDER BY c.display_order ASC, c.name ASC`;

    const results = await query(sql, params);
    const formatted = results.map(cat => this.formatCategory(cat));

    if (parseBoolean(include_children, true)) {
      return this.buildHierarchy(formatted);
    }

    return formatted;
  }

  /**
   * Build hierarchical category structure
   */
  buildHierarchy(categories) {
    const categoryMap = new Map();
    const roots = [];

    categories.forEach(cat => {
      categoryMap.set(cat.id, { ...cat, children: [] });
    });

    categories.forEach(cat => {
      const category = categoryMap.get(cat.id);
      if (cat.parentId) {
        const parent = categoryMap.get(cat.parentId);
        if (parent) {
          parent.children.push(category);
        } else {
          roots.push(category);
        }
      } else {
        roots.push(category);
      }
    });

    return roots;
  }

  /**
   * Update a category
   */
  async update(id, data) {
    const existing = await this.findById(id);

    // System categories can now be renamed freely for flexibility
    // Reporting uses category IDs, not names, so this is safe

    const {
      name = existing.name,
      description = existing.description,
      icon = existing.icon,
      color = existing.color,
      parent_id = existing.parentId,
      display_order = existing.displayOrder,
      is_active = existing.isActive,
    } = data;

    if (parent_id === id) {
      throw ApiError.badRequest('Category cannot be its own parent');
    }

    await query(`
      UPDATE categories SET
        name = ?, description = ?, icon = ?, color = ?, parent_id = ?,
        display_order = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [name.trim(), description ? description.trim() : null, icon, color, parent_id, display_order, parseBoolean(is_active, true), id]);

    return this.findById(id);
  }

  /**
   * Delete a category
   */
  async delete(id) {
    const existing = await this.findById(id);

    if (existing.isSystem) {
      throw ApiError.badRequest('Cannot delete system categories');
    }

    const usageResult = await query(`
      SELECT COUNT(*) as count FROM transactions WHERE category_id = ?
    `, [id]);

    if (usageResult[0]?.count > 0) {
      throw new ConflictError(
        `Cannot delete category with ${usageResult[0].count} transaction(s). Please reassign or delete them first.`
      );
    }

    // Update child categories
    await query(`UPDATE categories SET parent_id = NULL WHERE parent_id = ?`, [id]);
    await query(`DELETE FROM categories WHERE id = ?`, [id]);

    return { success: true, message: 'Category deleted successfully' };
  }

  /**
   * Get category statistics
   */
  async getStats(id, startDate, endDate) {
    const category = await this.findById(id);

    if (!startDate || !endDate) {
      throw ApiError.badRequest('Start date and end date are required');
    }

    const result = await query(`
      SELECT
        COUNT(*) as transaction_count,
        COALESCE(SUM(amount), 0) as total_amount,
        COALESCE(AVG(amount), 0) as avg_amount,
        MIN(amount) as min_amount,
        MAX(amount) as max_amount
      FROM transactions
      WHERE category_id = ?
        AND transaction_date >= ?
        AND transaction_date <= ?
    `, [id, startDate, endDate]);

    const stats = result[0] || {};

    return {
      category,
      stats: {
        transactionCount: stats.transaction_count || 0,
        totalAmount: parseNumber(stats.total_amount, 0),
        averageAmount: parseNumber(stats.avg_amount, 0),
        minAmount: stats.min_amount ? parseNumber(stats.min_amount, 0) : null,
        maxAmount: stats.max_amount ? parseNumber(stats.max_amount, 0) : null,
      },
    };
  }

  /**
   * Format category for API response
   */
  formatCategory(cat) {
    return {
      id: cat.id,
      name: cat.name,
      description: cat.description || null,
      type: cat.type,
      parentId: cat.parent_id,
      parentName: cat.parent_name || null,
      icon: cat.icon,
      color: cat.color,
      isSystem: Boolean(cat.is_system),
      isActive: Boolean(cat.is_active),
      displayOrder: cat.display_order,
      transactionCount: cat.transaction_count || 0,
      createdAt: cat.created_at,
      updatedAt: cat.updated_at,
    };
  }

  // Alias methods for controller compatibility
  async getAll(filters) { return this.findAll(filters); }
  async getById(id) { return this.findById(id); }
}

export default new CategoryService();
