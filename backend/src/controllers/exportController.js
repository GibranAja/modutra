/**
 * Export Controller
 * Handles HTTP requests for data export operations
 */
import exportService from '../services/exportService.js';
import { sendSuccess } from '../utils/response.js';
import { parseNumber } from '../utils/helpers.js';

class ExportController {
  /**
   * GET /api/export/transactions/csv
   */
  async exportTransactionsCSV(req, res, next) {
    try {
      const { start_date, end_date, account_id, category_id, type } = req.query;
      const result = await exportService.exportTransactionsCSV({
        start_date,
        end_date,
        account_id,
        category_id,
        type,
      });

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="transactions_${Date.now()}.csv"`);
      res.send(result.csv);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/export/transactions/json
   */
  async exportTransactionsJSON(req, res, next) {
    try {
      const { start_date, end_date, account_id, category_id, type } = req.query;
      const result = await exportService.exportTransactionsJSON({
        start_date,
        end_date,
        account_id,
        category_id,
        type,
      });

      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="transactions_${Date.now()}.json"`);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/export/report/monthly
   */
  async exportMonthlyReport(req, res, next) {
    try {
      const { year, month } = req.query;
      const result = await exportService.exportMonthlyReportCSV(
        parseNumber(year, new Date().getFullYear()),
        parseNumber(month, new Date().getMonth() + 1)
      );

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="monthly_report_${year}_${month}.csv"`);
      res.send(result.csv);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/export/backup
   */
  async exportBackup(req, res, next) {
    try {
      const backup = await exportService.exportFullBackup();

      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="modutra_backup_${Date.now()}.json"`);
      res.json(backup);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/export/formats
   */
  async getFormats(req, res, next) {
    try {
      sendSuccess(res, {
        formats: [
          { id: 'csv', name: 'CSV', description: 'Comma-separated values' },
          { id: 'json', name: 'JSON', description: 'JavaScript Object Notation' },
        ],
        exports: [
          { id: 'transactions', name: 'Transactions', formats: ['csv', 'json'] },
          { id: 'monthly-report', name: 'Monthly Report', formats: ['csv'] },
          { id: 'backup', name: 'Full Backup', formats: ['json'] },
        ],
      });
    } catch (error) {
      next(error);
    }
  }
}

export default new ExportController();
