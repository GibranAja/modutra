import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { startOfMonth, endOfMonth, subMonths, format, parseISO } from 'date-fns';
import api from '@/services/api';

export const useTransactionStore = defineStore('transactions', () => {
  // State
  const transactions = ref([]);
  const currentTransaction = ref(null);
  const isLoading = ref(false);
  const error = ref(null);
  const pagination = ref({
    total: 0,
    limit: 50,
    offset: 0,
    hasMore: false
  });
  const filters = ref({
    account_id: null,
    category_id: null,
    type: null,
    start_date: null,
    end_date: null,
    search: ''
  });

  // Getters
  const incomeTransactions = computed(() =>
    transactions.value.filter(t => t.type === 'income')
  );

  const expenseTransactions = computed(() =>
    transactions.value.filter(t => t.type === 'expense')
  );

  const totalIncome = computed(() =>
    incomeTransactions.value.reduce((sum, t) => sum + t.amount, 0)
  );

  const totalExpense = computed(() =>
    expenseTransactions.value.reduce((sum, t) => sum + t.amount, 0)
  );

  const netAmount = computed(() => totalIncome.value - totalExpense.value);

  // Monthly calculations
  const currentMonthStart = computed(() => startOfMonth(new Date()));
  const currentMonthEnd = computed(() => endOfMonth(new Date()));
  const lastMonthStart = computed(() => startOfMonth(subMonths(new Date(), 1)));
  const lastMonthEnd = computed(() => endOfMonth(subMonths(new Date(), 1)));

  const currentMonthTransactions = computed(() =>
    transactions.value.filter(t => {
      const txDate = parseISO(t.transactionDate || t.transaction_date);
      return txDate >= currentMonthStart.value && txDate <= currentMonthEnd.value;
    })
  );

  const lastMonthTransactions = computed(() =>
    transactions.value.filter(t => {
      const txDate = parseISO(t.transactionDate || t.transaction_date);
      return txDate >= lastMonthStart.value && txDate <= lastMonthEnd.value;
    })
  );

  const monthlyIncome = computed(() =>
    currentMonthTransactions.value
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + (t.amount || 0), 0)
  );

  const monthlyExpense = computed(() =>
    currentMonthTransactions.value
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + (t.amount || 0), 0)
  );

  const lastMonthIncome = computed(() =>
    lastMonthTransactions.value
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + (t.amount || 0), 0)
  );

  const lastMonthExpense = computed(() =>
    lastMonthTransactions.value
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + (t.amount || 0), 0)
  );

  const incomeTrend = computed(() => {
    if (lastMonthIncome.value === 0) return 0;
    return ((monthlyIncome.value - lastMonthIncome.value) / lastMonthIncome.value) * 100;
  });

  const expenseTrend = computed(() => {
    if (lastMonthExpense.value === 0) return 0;
    return ((monthlyExpense.value - lastMonthExpense.value) / lastMonthExpense.value) * 100;
  });

  const spendingByCategory = computed(() => {
    const spending = {};
    currentMonthTransactions.value
      .filter(t => t.type === 'expense')
      .forEach(t => {
        const catId = t.categoryId || t.category_id;
        const catName = t.categoryName || t.category_name || 'Uncategorized';
        const catColor = t.categoryColor || t.category_color || '#6b7280';
        if (!spending[catId]) {
          spending[catId] = {
            categoryId: catId,
            categoryName: catName,
            categoryColor: catColor,
            total: 0
          };
        }
        spending[catId].total += t.amount || 0;
      });
    return Object.values(spending).sort((a, b) => b.total - a.total);
  });

  const monthlyTrend = computed(() => {
    const trend = [];
    for (let i = 5; i >= 0; i--) {
      const monthStart = startOfMonth(subMonths(new Date(), i));
      const monthEnd = endOfMonth(subMonths(new Date(), i));
      const monthTxs = transactions.value.filter(t => {
        const txDate = parseISO(t.transactionDate || t.transaction_date);
        return txDate >= monthStart && txDate <= monthEnd;
      });
      trend.push({
        month: format(monthStart, 'MMM'),
        income: monthTxs.filter(t => t.type === 'income').reduce((sum, t) => sum + (t.amount || 0), 0),
        expense: monthTxs.filter(t => t.type === 'expense').reduce((sum, t) => sum + (t.amount || 0), 0)
      });
    }
    return trend;
  });

  const transactionsByDate = computed(() => {
    const grouped = {};
    for (const tx of transactions.value) {
      const date = tx.transactionDate;
      if (!grouped[date]) {
        grouped[date] = [];
      }
      grouped[date].push(tx);
    }
    return grouped;
  });

  // Actions
  const fetchTransactions = async (resetPagination = true) => {
    isLoading.value = true;
    error.value = null;

    try {
      if (resetPagination) {
        pagination.value.offset = 0;
      }

      const params = {
        ...filters.value,
        limit: pagination.value.limit,
        offset: pagination.value.offset
      };

      // Remove null/empty values
      Object.keys(params).forEach(key => {
        if (params[key] === null || params[key] === '') {
          delete params[key];
        }
      });

      const response = await api.get('/transactions', { params });

      if (resetPagination) {
        transactions.value = response.data;
      } else {
        transactions.value = [...transactions.value, ...response.data];
      }

      pagination.value = response.pagination;
    } catch (err) {
      error.value = err.response?.data?.message || 'Failed to fetch transactions';
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const loadMore = async () => {
    if (!pagination.value.hasMore || isLoading.value) return;

    pagination.value.offset += pagination.value.limit;
    await fetchTransactions(false);
  };

  const getTransaction = async (id) => {
    isLoading.value = true;
    error.value = null;

    try {
      const response = await api.get(`/transactions/${id}`);
      currentTransaction.value = response.data;
      return response.data;
    } catch (err) {
      error.value = err.response?.data?.message || 'Failed to fetch transaction';
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const createTransaction = async (data) => {
    isLoading.value = true;
    error.value = null;

    try {
      const response = await api.post('/transactions', data);
      transactions.value.unshift(response.data);
      return response.data;
    } catch (err) {
      error.value = err.response?.data?.message || 'Failed to create transaction';
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const updateTransaction = async (id, data) => {
    isLoading.value = true;
    error.value = null;

    try {
      const response = await api.put(`/transactions/${id}`, data);
      const index = transactions.value.findIndex(t => t.id === id);
      if (index !== -1) {
        transactions.value[index] = response.data;
      }
      return response.data;
    } catch (err) {
      error.value = err.response?.data?.message || 'Failed to update transaction';
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const deleteTransaction = async (id) => {
    isLoading.value = true;
    error.value = null;

    try {
      await api.delete(`/transactions/${id}`);
      transactions.value = transactions.value.filter(t => t.id !== id);
    } catch (err) {
      error.value = err.response?.data?.message || 'Failed to delete transaction';
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const setFilters = (newFilters) => {
    filters.value = { ...filters.value, ...newFilters };
  };

  const clearFilters = () => {
    filters.value = {
      account_id: null,
      category_id: null,
      type: null,
      start_date: null,
      end_date: null,
      search: ''
    };
  };

  const clearCurrentTransaction = () => {
    currentTransaction.value = null;
  };

  return {
    // State
    transactions,
    currentTransaction,
    isLoading,
    error,
    pagination,
    filters,
    // Getters
    incomeTransactions,
    expenseTransactions,
    totalIncome,
    totalExpense,
    netAmount,
    monthlyIncome,
    monthlyExpense,
    incomeTrend,
    expenseTrend,
    spendingByCategory,
    monthlyTrend,
    transactionsByDate,
    // Actions
    fetchTransactions,
    loadMore,
    getTransaction,
    createTransaction,
    updateTransaction,
    deleteTransaction,
    setFilters,
    clearFilters,
    clearCurrentTransaction
  };
});

// Alias for plural naming convention
export const useTransactionsStore = useTransactionStore;
