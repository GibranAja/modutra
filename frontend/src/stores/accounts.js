import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import api from '@/services/api';

export const useAccountStore = defineStore('accounts', () => {
  // State
  const accounts = ref([]);
  const totalBalance = ref(null);
  const isLoading = ref(false);
  const error = ref(null);

  // Getters
  const activeAccounts = computed(() =>
    accounts.value.filter(a => a.isActive)
  );

  const accountsByType = computed(() => {
    const grouped = {};
    for (const account of accounts.value) {
      if (!grouped[account.type]) {
        grouped[account.type] = [];
      }
      grouped[account.type].push(account);
    }
    return grouped;
  });

  const accountById = computed(() => {
    const map = new Map();
    accounts.value.forEach(a => map.set(a.id, a));
    return (id) => map.get(id);
  });

  const defaultAccount = computed(() =>
    accounts.value.find(a => a.isActive) || null
  );

  const totalActiveBalance = computed(() =>
    activeAccounts.value.reduce((sum, a) => sum + a.currentBalance, 0)
  );

  // Actions
  const fetchAccounts = async (filters = {}) => {
    isLoading.value = true;
    error.value = null;

    try {
      const response = await api.get('/accounts', { params: filters });
      accounts.value = response.data;
    } catch (err) {
      error.value = err.message || 'Failed to fetch accounts';
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const fetchTotalBalance = async () => {
    try {
      const response = await api.get('/accounts/balance');
      totalBalance.value = response.data;
      return response.data;
    } catch (err) {
      error.value = err.message || 'Failed to fetch balance';
      throw err;
    }
  };

  const createAccount = async (data) => {
    isLoading.value = true;
    error.value = null;

    try {
      const response = await api.post('/accounts', data);
      accounts.value.push(response.data);
      return response.data;
    } catch (err) {
      error.value = err.message || 'Failed to create account';
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const updateAccount = async (id, data) => {
    isLoading.value = true;
    error.value = null;

    try {
      const response = await api.put(`/accounts/${id}`, data);
      const index = accounts.value.findIndex(a => a.id === id);
      if (index !== -1) {
        accounts.value[index] = response.data;
      }
      return response.data;
    } catch (err) {
      error.value = err.message || 'Failed to update account';
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const recalculateBalance = async (id) => {
    isLoading.value = true;
    error.value = null;

    try {
      const response = await api.put(`/accounts/${id}/recalculate`);
      const index = accounts.value.findIndex(a => a.id === id);
      if (index !== -1) {
        accounts.value[index] = response.data;
      }
      return response.data;
    } catch (err) {
      error.value = err.message || 'Failed to recalculate balance';
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const deleteAccount = async (id) => {
    isLoading.value = true;
    error.value = null;

    try {
      await api.delete(`/accounts/${id}`);
      accounts.value = accounts.value.filter(a => a.id !== id);
    } catch (err) {
      error.value = err.message || 'Failed to delete account';
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const reorderAccounts = async (orderedIds) => {
    try {
      const response = await api.post('/accounts/reorder', { orderedIds });
      accounts.value = response.data;
    } catch (err) {
      error.value = err.message || 'Failed to reorder accounts';
      throw err;
    }
  };

  const updateBalance = async (id, amount) => {
    isLoading.value = true;
    error.value = null;

    try {
      const response = await api.patch(`/accounts/${id}/balance`, { amount });
      const index = accounts.value.findIndex(a => a.id === id);
      if (index !== -1) {
        accounts.value[index] = response.data;
      }
      return response.data;
    } catch (err) {
      error.value = err.message || 'Failed to update balance';
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  return {
    // State
    accounts,
    totalBalance,
    isLoading,
    error,
    // Getters
    activeAccounts,
    accountsByType,
    accountById,
    defaultAccount,
    totalActiveBalance,
    // Actions
    fetchAccounts,
    fetchTotalBalance,
    createAccount,
    updateAccount,
    recalculateBalance,
    deleteAccount,
    reorderAccounts,
    updateBalance
  };
});

// Alias for plural naming convention
export const useAccountsStore = useAccountStore;
