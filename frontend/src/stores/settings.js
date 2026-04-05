import { defineStore } from 'pinia';
import { ref, computed, watch } from 'vue';
import api from '@/services/api';

export const useSettingsStore = defineStore('settings', () => {
  // State
  const settings = ref({});
  const isLoading = ref(false);
  const error = ref(null);

  // Common settings getters
  const currency = computed(() => settings.value.general?.currency || 'IDR');
  const locale = computed(() => settings.value.general?.locale || 'id-ID');
  const dateFormat = computed(() => settings.value.display?.dateFormat || 'DD/MM/YYYY');
  const theme = computed(() => settings.value.appearance?.theme || 'light');
  const defaultAccountId = computed(() => settings.value.defaults?.defaultAccountId || null);
  const showRunningBalance = computed(() => settings.value.display?.showRunningBalance ?? true);

  // Currency formatter
  const formatCurrency = computed(() => {
    return (amount) => {
      return new Intl.NumberFormat(locale.value, {
        style: 'currency',
        currency: currency.value,
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
      }).format(amount);
    };
  });

  // Date formatter
  const formatDate = computed(() => {
    return (date, options = {}) => {
      const d = new Date(date);
      return new Intl.DateTimeFormat(locale.value, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        ...options
      }).format(d);
    };
  });

  // Actions
  const fetchSettings = async () => {
    isLoading.value = true;
    error.value = null;

    try {
      const response = await api.get('/settings');
      settings.value = response.data;
    } catch (err) {
      error.value = err.response?.data?.message || 'Failed to fetch settings';
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const updateSetting = async (key, value, options = {}) => {
    try {
      const response = await api.put(`/settings/${key}`, { value, ...options });

      // Update local state
      const category = options.category || 'general';
      if (!settings.value[category]) {
        settings.value[category] = {};
      }
      settings.value[category][key] = response.data.value;

      return response.data;
    } catch (err) {
      error.value = err.response?.data?.message || 'Failed to update setting';
      throw err;
    }
  };

  const updateMultipleSettings = async (newSettings) => {
    try {
      const response = await api.put('/settings', newSettings);
      await fetchSettings(); // Refresh all settings
      return response.data;
    } catch (err) {
      error.value = err.response?.data?.message || 'Failed to update settings';
      throw err;
    }
  };

  const resetToDefaults = async () => {
    try {
      const response = await api.post('/settings/reset');
      settings.value = response.data;
      return response.data;
    } catch (err) {
      error.value = err.response?.data?.message || 'Failed to reset settings';
      throw err;
    }
  };

  const getSetting = (category, key, defaultValue = null) => {
    return settings.value[category]?.[key] ?? defaultValue;
  };

  // Watch for theme changes and apply to document
  watch(theme, (newTheme) => {
    document.documentElement.setAttribute('data-theme', newTheme);
  }, { immediate: true });

  return {
    // State
    settings,
    isLoading,
    error,
    // Getters
    currency,
    locale,
    dateFormat,
    theme,
    defaultAccountId,
    showRunningBalance,
    formatCurrency,
    formatDate,
    // Actions
    fetchSettings,
    updateSetting,
    updateMultipleSettings,
    resetToDefaults,
    getSetting
  };
});
