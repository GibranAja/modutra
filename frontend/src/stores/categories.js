import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import api from '@/services/api';

export const useCategoryStore = defineStore('categories', () => {
  // State
  const categories = ref([]);
  const isLoading = ref(false);
  const error = ref(null);

  // Getters
  const incomeCategories = computed(() =>
    categories.value.filter(c => c.type === 'income' && c.isActive)
  );

  const expenseCategories = computed(() =>
    categories.value.filter(c => c.type === 'expense' && c.isActive)
  );

  const activeCategories = computed(() =>
    categories.value.filter(c => c.isActive)
  );

  const categoryById = computed(() => {
    const map = new Map();
    categories.value.forEach(c => map.set(c.id, c));
    return (id) => map.get(id);
  });

  const hierarchicalCategories = computed(() => {
    const roots = categories.value.filter(c => !c.parentId && c.isActive);
    return roots.map(root => ({
      ...root,
      children: categories.value.filter(c => c.parentId === root.id && c.isActive)
    }));
  });

  // Actions
  const fetchCategories = async (filters = {}) => {
    isLoading.value = true;
    error.value = null;

    try {
      const response = await api.get('/categories', { params: filters });
      categories.value = response.data;
    } catch (err) {
      error.value = err.message || 'Failed to fetch categories';
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const createCategory = async (data) => {
    isLoading.value = true;
    error.value = null;

    try {
      const response = await api.post('/categories', data);
      categories.value.push(response.data);
      return response.data;
    } catch (err) {
      error.value = err.message || 'Failed to create category';
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const updateCategory = async (id, data) => {
    isLoading.value = true;
    error.value = null;

    try {
      const response = await api.put(`/categories/${id}`, data);
      const index = categories.value.findIndex(c => c.id === id);
      if (index !== -1) {
        categories.value[index] = response.data;
      }
      return response.data;
    } catch (err) {
      error.value = err.message || 'Failed to update category';
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const deleteCategory = async (id) => {
    isLoading.value = true;
    error.value = null;

    try {
      await api.delete(`/categories/${id}`);
      categories.value = categories.value.filter(c => c.id !== id);
    } catch (err) {
      error.value = err.message || 'Failed to delete category';
      throw err;
    } finally {
      isLoading.value = false;
    }
  };

  const getCategoryStats = async (id, startDate, endDate) => {
    try {
      const response = await api.get(`/categories/${id}/stats`, {
        params: { start_date: startDate, end_date: endDate }
      });
      return response.data;
    } catch (err) {
      error.value = err.message || 'Failed to fetch category stats';
      throw err;
    }
  };

  return {
    // State
    categories,
    isLoading,
    error,
    // Getters
    incomeCategories,
    expenseCategories,
    activeCategories,
    categoryById,
    hierarchicalCategories,
    // Actions
    fetchCategories,
    createCategory,
    updateCategory,
    deleteCategory,
    getCategoryStats
  };
});

// Alias for plural naming convention
export const useCategoriesStore = useCategoryStore;
