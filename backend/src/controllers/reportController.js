/**
 * Report Controller
 * Handles HTTP requests for report operations
 */
import reportService from '../services/reportService.js';
import { sendSuccess } from '../utils/response.js';
import { parseNumber } from '../utils/helpers.js';

class ReportController {
  /**
   * GET /api/reports/dashboard
   */
  async getDashboard(req, res, next) {
    try {
      const dashboard = await reportService.getDashboard();
      sendSuccess(res, dashboard);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/reports/monthly
   */
  async getMonthly(req, res, next) {
    try {
      const { year, month } = req.query;
      const report = await reportService.getMonthlyReport(
        parseNumber(year, new Date().getFullYear()),
        parseNumber(month, new Date().getMonth() + 1)
      );
      sendSuccess(res, report);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/reports/yearly
   */
  async getYearly(req, res, next) {
    try {
      const { year } = req.query;
      const report = await reportService.getYearlyReport(
        parseNumber(year, new Date().getFullYear())
      );
      sendSuccess(res, report);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/reports/category
   */
  async getCategoryAnalysis(req, res, next) {
    try {
      const { category_id, start_date, end_date } = req.query;
      const report = await reportService.getCategoryAnalysis(category_id, {
        start_date,
        end_date,
      });
      sendSuccess(res, report);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/reports/cashflow
   */
  async getCashFlow(req, res, next) {
    try {
      const { start_date, end_date, group_by } = req.query;
      const report = await reportService.getCashFlow({
        startDate: start_date,
        endDate: end_date,
        groupBy: group_by || 'month',
      });
      sendSuccess(res, report);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/reports/trends
   */
  async getTrends(req, res, next) {
    try {
      const { months } = req.query;
      const trends = await reportService.getTrends(parseNumber(months, 6));
      sendSuccess(res, trends);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/reports/net-worth
   */
  async getNetWorth(req, res, next) {
    try {
      const netWorth = await reportService.getNetWorth();
      sendSuccess(res, netWorth);
    } catch (error) {
      next(error);
    }
  }
}

export default new ReportController();
