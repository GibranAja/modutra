import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import api from '@/services/api';

export const useBudgetStore = defineStore('budgets', () => {
  // State
  const budgets = ref([]);
  const alerts = ref([]);
  const monthlySummary = ref(null);
  const isLoading = ref(false);
  const error = ref(null);

  // Getters
  const activeBudgets = computed(() =>
    budgets.value.filter(b => b.isActive)
  );

  const overBudgetItems = computed(() =>
    budgets.value.filter(b => b.spending?.percentage >= 100)
  );

  const warningBudgets = computed(() =>
    budgets.value.filter(b =>
      b.spending?.percentage >= b.warningThreshold &&
      b.spending?.percentage < 100
    )
  );

  const healthyBudgets = computed(() =>
    budgets.value.filter(b => b.spending?.percentage < b.warningThreshold)
  );

  const totalBudgeted = computed(() =>
    budgets.value.reduce((sum, b) => sum + b.amount, 0)
  );

  const totalSpent = computed(() =>
    budgets.value.reduce((sum, b) => sum + (b.spending?.spent || 0), 0)
  );

  const unreadAlerts = computed(() =>
    alerts.value.filter(a => !a.isDismissed)
  );

  // Alias for dashboard compatibility
  const currentMonthBudgets = computed(() => activeBudgets.value);

  // Actions
  const fetchBudgets = async (filters = {}) => {
    isLoading.value = true;
    error.value = null;

    try {
      const response = await api.get('/budgets', { params: filters });
      budgets.value = response.data;
    } catch (err) {
      error.value = err.response?.data?.message || 'Failed to fetch budgets';
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const fetchMonthlySummary = async (year, month) => {
    isLoading.value = true;
    error.value = null;

    try {
      const response = await api.get(`/budgets/summary/${year}/${month}`);
      monthlySummary.value = response.data;
      budgets.value = response.data.budgets;
      return response.data;
    } catch (err) {
      error.value = err.response?.data?.message || 'Failed to fetch budget summary';
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const fetchAlerts = async () => {
    try {
      const response = await api.get('/budgets/alerts');
      alerts.value = response.data;
    } catch (err) {
      error.value = err.response?.data?.message || 'Failed to fetch alerts';
      throw err;
    }
  };

  const checkAlerts = async () => {
    try {
      const response = await api.post('/budgets/alerts/check');
      await fetchAlerts();
      return response.data;
    } catch (err) {
      error.value = err.response?.data?.message || 'Failed to check alerts';
      throw err;
    }
  };

  const dismissAlert = async (id) => {
    try {
      await api.post(`/budgets/alerts/${id}/dismiss`);
      const index = alerts.value.findIndex(a => a.id === id);
      if (index !== -1) {
        alerts.value.splice(index, 1);
      }
    } catch (err) {
      error.value = err.response?.data?.message || 'Failed to dismiss alert';
      throw err;
    }
  };

  const createBudget = async (data) => {
    isLoading.value = true;
    error.value = null;

    try {
      // Transform camelCase to snake_case for backend
      const payload = {
        category_id: data.categoryId,
        amount: data.amount,
        period_type: data.periodType,
        budget_month: data.budgetMonth,
        budget_year: data.budgetYear,
        warning_threshold: data.warningThreshold,
        critical_threshold: data.criticalThreshold,
        allow_rollover: data.allowRollover,
        notes: data.notes
      };
      const response = await api.post('/budgets', payload);
      budgets.value.push(response.data);
      return response.data;
    } catch (err) {
      error.value = err.response?.data?.message || 'Failed to create budget';
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const updateBudget = async (id, data) => {
    isLoading.value = true;
    error.value = null;

    try {
      // Transform camelCase to snake_case for backend
      const payload = {
        category_id: data.categoryId,
        amount: data.amount,
        period_type: data.periodType,
        budget_month: data.budgetMonth,
        budget_year: data.budgetYear,
        warning_threshold: data.warningThreshold,
        critical_threshold: data.criticalThreshold,
        allow_rollover: data.allowRollover,
        notes: data.notes
      };
      const response = await api.put(`/budgets/${id}`, payload);
      const index = budgets.value.findIndex(b => b.id === id);
      if (index !== -1) {
        budgets.value[index] = response.data;
      }
      return response.data;
    } catch (err) {
      error.value = err.response?.data?.message || 'Failed to update budget';
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const deleteBudget = async (id) => {
    isLoading.value = true;
    error.value = null;

    try {
      await api.delete(`/budgets/${id}`);
      budgets.value = budgets.value.filter(b => b.id !== id);
    } catch (err) {
      error.value = err.response?.data?.message || 'Failed to delete budget';
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  return {
    // State
    budgets,
    alerts,
    monthlySummary,
    isLoading,
    error,
    // Getters
    activeBudgets,
    currentMonthBudgets,
    overBudgetItems,
    warningBudgets,
    healthyBudgets,
    totalBudgeted,
    totalSpent,
    unreadAlerts,
    // Actions
    fetchBudgets,
    fetchMonthlySummary,
    fetchAlerts,
    checkAlerts,
    dismissAlert,
    createBudget,
    updateBudget,
    deleteBudget
  };
});

// Alias for plural naming convention
export const useBudgetsStore = useBudgetStore;
