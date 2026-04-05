import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    const message = error.response?.data?.message || error.message || 'An error occurred';
    console.error('API Error:', message);

    // Create a new error with the backend message for better error handling
    const customError = new Error(message);
    customError.originalError = error;
    customError.status = error.response?.status;
    customError.data = error.response?.data;

    return Promise.reject(customError);
  }
);

// ============================================
// Transaction Services
// ============================================
export const transactionService = {
  getAll: (params = {}) => api.get('/transactions', { params }),
  getById: (id) => api.get(`/transactions/${id}`),
  create: (data) => api.post('/transactions', data),
  update: (id, data) => api.put(`/transactions/${id}`, data),
  delete: (id) => api.delete(`/transactions/${id}`),
  getByDateRange: (startDate, endDate) => api.get('/transactions', {
    params: { startDate, endDate }
  }),
  getByAccount: (accountId) => api.get('/transactions', {
    params: { accountId }
  }),
  getByCategory: (categoryId) => api.get('/transactions', {
    params: { categoryId }
  })
};

// ============================================
// Category Services
// ============================================
export const categoryService = {
  getAll: () => api.get('/categories'),
  getById: (id) => api.get(`/categories/${id}`),
  getByType: (type) => api.get('/categories', { params: { type } }),
  create: (data) => api.post('/categories', data),
  update: (id, data) => api.put(`/categories/${id}`, data),
  delete: (id) => api.delete(`/categories/${id}`)
};

// ============================================
// Account Services
// ============================================
export const accountService = {
  getAll: () => api.get('/accounts'),
  getById: (id) => api.get(`/accounts/${id}`),
  create: (data) => api.post('/accounts', data),
  update: (id, data) => api.put(`/accounts/${id}`, data),
  delete: (id) => api.delete(`/accounts/${id}`),
  updateBalance: (id, amount) => api.patch(`/accounts/${id}/balance`, { amount })
};

// ============================================
// Budget Services
// ============================================
export const budgetService = {
  getAll: (params = {}) => api.get('/budgets', { params }),
  getById: (id) => api.get(`/budgets/${id}`),
  getByPeriod: (month, year) => api.get('/budgets', { params: { month, year } }),
  create: (data) => api.post('/budgets', data),
  update: (id, data) => api.put(`/budgets/${id}`, data),
  delete: (id) => api.delete(`/budgets/${id}`),
  getProgress: (id) => api.get(`/budgets/${id}/progress`)
};

// ============================================
// Recurring Transaction Services
// ============================================
export const recurringService = {
  getAll: () => api.get('/recurring'),
  getById: (id) => api.get(`/recurring/${id}`),
  create: (data) => api.post('/recurring', data),
  update: (id, data) => api.put(`/recurring/${id}`, data),
  delete: (id) => api.delete(`/recurring/${id}`),
  toggle: (id, isActive) => api.patch(`/recurring/${id}/toggle`, { isActive }),
  process: () => api.post('/recurring/process')
};

// ============================================
// Report Services
// ============================================
export const reportService = {
  getSummary: (params = {}) => api.get('/reports/summary', { params }),
  getSpendingByCategory: (params = {}) => api.get('/reports/spending', { params }),
  getTrends: (params = {}) => api.get('/reports/trends', { params }),
  getIncomeVsExpense: (params = {}) => api.get('/reports/income-vs-expense', { params }),
  getMonthlyOverview: (year, month) => api.get('/reports/monthly', {
    params: { year, month }
  }),
  getYearlyOverview: (year) => api.get('/reports/yearly', { params: { year } })
};

// ============================================
// Settings Services
// ============================================
export const settingsService = {
  get: () => api.get('/settings'),
  update: (data) => api.put('/settings', data),
  reset: () => api.post('/settings/reset')
};

// ============================================
// Export Services
// ============================================
export const exportService = {
  toCSV: (params = {}) => api.get('/export/csv', {
    params,
    responseType: 'blob'
  }),
  toJSON: () => api.get('/export/json', {
    responseType: 'blob'
  }),
  downloadBlob: (blob, filename) => {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }
};

// ============================================
// Dashboard Services
// ============================================
export const dashboardService = {
  getOverview: () => api.get('/dashboard/overview'),
  getRecentTransactions: (limit = 5) => api.get('/transactions', {
    params: { limit, sort: '-date' }
  }),
  getQuickStats: () => api.get('/dashboard/stats')
};

export default api;
