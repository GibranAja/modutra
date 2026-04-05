<template>
  <div class="categories-view">
    <!-- Header -->
    <header class="categories-view__header">
      <div class="categories-view__title-section">
        <h1 class="categories-view__title">Categories</h1>
        <p class="categories-view__subtitle">Organize your transactions with custom categories</p>
      </div>
      <BaseButton @click="openAddModal">
        <i class="fas fa-plus"></i>
        Add Category
      </BaseButton>
    </header>

    <!-- Type Tabs -->
    <div class="categories-view__tabs">
      <button
        class="categories-view__tab"
        :class="{ 'categories-view__tab--active': activeTab === 'expense' }"
        @click="activeTab = 'expense'"
      >
        <i class="fas fa-arrow-up"></i>
        Expense Categories
        <span class="categories-view__tab-count">{{ expenseCategories.length }}</span>
      </button>
      <button
        class="categories-view__tab"
        :class="{ 'categories-view__tab--active': activeTab === 'income' }"
        @click="activeTab = 'income'"
      >
        <i class="fas fa-arrow-down"></i>
        Income Categories
        <span class="categories-view__tab-count">{{ incomeCategories.length }}</span>
      </button>
    </div>

    <!-- Categories Grid -->
    <div class="categories-view__content">
      <div v-if="loading" class="categories-view__loading">
        <i class="fas fa-spinner fa-spin"></i>
        <span>Loading categories...</span>
      </div>

      <div v-else-if="displayedCategories.length" class="categories-view__grid">
        <div
          v-for="category in displayedCategories"
          :key="category.id"
          class="category-card"
          @click="openEditModal(category)"
        >
          <div
            class="category-card__icon"
            :style="{ backgroundColor: category.color }"
          >
            <i :class="category.icon"></i>
          </div>
          <div class="category-card__info">
            <h3 class="category-card__name">{{ category.name }}</h3>
            <p class="category-card__description">
              {{ category.description || 'No description' }}
            </p>
          </div>
          <div class="category-card__stats">
            <span class="category-card__count">
              {{ category.transactionCount || 0 }} transactions
            </span>
          </div>
        </div>
      </div>

      <EmptyState
        v-else
        icon="fas fa-tags"
        :title="`No ${activeTab} categories`"
        description="Create categories to organize your transactions"
        size="large"
      >
        <BaseButton @click="openAddModal">
          <i class="fas fa-plus"></i>
          Add Category
        </BaseButton>
      </EmptyState>
    </div>

    <!-- Add/Edit Category Modal -->
    <BaseModal
      v-model="isModalOpen"
      :title="isEditing ? 'Edit Category' : 'Add Category'"
      size="medium"
    >
      <form @submit.prevent="handleSubmit" class="category-form">
        <!-- Category Type -->
        <div class="category-form__type-toggle">
          <button
            type="button"
            class="category-form__type-btn"
            :class="{ 'category-form__type-btn--active': form.type === 'expense' }"
            @click="form.type = 'expense'"
          >
            <i class="fas fa-arrow-up"></i>
            Expense
          </button>
          <button
            type="button"
            class="category-form__type-btn"
            :class="{ 'category-form__type-btn--active': form.type === 'income' }"
            @click="form.type = 'income'"
          >
            <i class="fas fa-arrow-down"></i>
            Income
          </button>
        </div>

        <BaseInput
          v-model="form.name"
          label="Category Name"
          placeholder="e.g., Groceries, Salary"
          :error="errors.name"
          required
        />

        <BaseInput
          v-model="form.description"
          label="Description"
          placeholder="Optional description"
        />

        <!-- Icon Picker -->
        <div class="category-form__field">
          <label class="category-form__label">Icon</label>
          <div class="category-form__icons">
            <button
              v-for="icon in iconOptions"
              :key="icon"
              type="button"
              class="category-form__icon-btn"
              :class="{ 'category-form__icon-btn--active': form.icon === icon }"
              @click="form.icon = icon"
            >
              <i :class="icon"></i>
            </button>
          </div>
        </div>

        <!-- Color Picker -->
        <div class="category-form__field">
          <label class="category-form__label">Color</label>
          <div class="category-form__colors">
            <button
              v-for="color in colorOptions"
              :key="color"
              type="button"
              class="category-form__color-btn"
              :class="{ 'category-form__color-btn--active': form.color === color }"
              :style="{ backgroundColor: color }"
              @click="form.color = color"
            >
              <i v-if="form.color === color" class="fas fa-check"></i>
            </button>
          </div>
        </div>

        <!-- Preview -->
        <div class="category-form__preview">
          <label class="category-form__label">Preview</label>
          <div class="category-form__preview-card">
            <div
              class="category-form__preview-icon"
              :style="{ backgroundColor: form.color }"
            >
              <i :class="form.icon"></i>
            </div>
            <span class="category-form__preview-name">
              {{ form.name || 'Category Name' }}
            </span>
          </div>
        </div>
      </form>

      <template #footer>
        <BaseButton variant="ghost" @click="closeModal">Cancel</BaseButton>
        <BaseButton
          v-if="isEditing && !selectedCategory?.isDefault"
          variant="danger"
          @click="confirmDelete"
        >
          Delete
        </BaseButton>
        <BaseButton @click="handleSubmit" :loading="saving" :disabled="isEditing && !hasChanges">
          {{ isEditing ? 'Update' : 'Add' }} Category
        </BaseButton>
      </template>
    </BaseModal>

    <!-- Delete Confirmation -->
    <ConfirmDialog
      v-model="showDeleteConfirm"
      title="Delete Category"
      message="Are you sure you want to delete this category? Transactions using this category will need to be reassigned."
      icon="fas fa-trash-alt"
      type="danger"
      confirmText="Delete"
      :loading="deleting"
      @confirm="handleDelete"
    />
  </div>
</template>

<script setup>
import { ref, computed, reactive, onMounted } from 'vue';
import { useCategoriesStore } from '@/stores/categories';
import { useNotificationsStore } from '@/stores/notifications';

import BaseButton from '@/components/ui/BaseButton.vue';
import BaseInput from '@/components/ui/BaseInput.vue';
import BaseModal from '@/components/ui/BaseModal.vue';
import EmptyState from '@/components/ui/EmptyState.vue';
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue';

const categoriesStore = useCategoriesStore();
const notificationsStore = useNotificationsStore();

// State
const loading = ref(true);
const saving = ref(false);
const deleting = ref(false);
const isModalOpen = ref(false);
const showDeleteConfirm = ref(false);
const isEditing = ref(false);
const selectedCategory = ref(null);
const activeTab = ref('expense');

const form = reactive({
  type: 'expense',
  name: '',
  description: '',
  icon: 'fas fa-tag',
  color: '#083433'
});

const errors = reactive({
  name: ''
});

// Options
const iconOptions = [
  'fas fa-tag',
  'fas fa-shopping-cart',
  'fas fa-utensils',
  'fas fa-car',
  'fas fa-home',
  'fas fa-bolt',
  'fas fa-heartbeat',
  'fas fa-graduation-cap',
  'fas fa-gamepad',
  'fas fa-film',
  'fas fa-music',
  'fas fa-plane',
  'fas fa-gift',
  'fas fa-tshirt',
  'fas fa-cut',
  'fas fa-dog',
  'fas fa-baby',
  'fas fa-dumbbell',
  'fas fa-coffee',
  'fas fa-wine-glass',
  'fas fa-briefcase',
  'fas fa-chart-line',
  'fas fa-piggy-bank',
  'fas fa-hand-holding-usd',
  'fas fa-money-bill-wave',
  'fas fa-laptop',
  'fas fa-mobile-alt',
  'fas fa-tools',
  'fas fa-book',
  'fas fa-pill'
];

const colorOptions = [
  '#083433', // Primary
  '#d99a48', // Accent
  '#ef4444', // Red
  '#f97316', // Orange
  '#f59e0b', // Amber
  '#84cc16', // Lime
  '#22c55e', // Green
  '#14b8a6', // Teal
  '#06b6d4', // Cyan
  '#3b82f6', // Blue
  '#6366f1', // Indigo
  '#8b5cf6', // Violet
  '#a855f7', // Purple
  '#d946ef', // Fuchsia
  '#ec4899', // Pink
  '#6b7280'  // Gray
];

// Computed
const categories = computed(() => categoriesStore.categories);

const expenseCategories = computed(() =>
  categories.value.filter(c => c.type === 'expense')
);

const incomeCategories = computed(() =>
  categories.value.filter(c => c.type === 'income')
);

const displayedCategories = computed(() =>
  activeTab.value === 'expense' ? expenseCategories.value : incomeCategories.value
);

const hasChanges = computed(() => {
  if (!isEditing.value || !selectedCategory.value) return true;

  return (
    form.type !== selectedCategory.value.type ||
    form.name !== selectedCategory.value.name ||
    form.description !== (selectedCategory.value.description || '') ||
    form.icon !== selectedCategory.value.icon ||
    form.color !== selectedCategory.value.color
  );
});

// Methods
const resetForm = () => {
  form.type = activeTab.value;
  form.name = '';
  form.description = '';
  form.icon = 'fas fa-tag';
  form.color = '#083433';
  errors.name = '';
};

const openAddModal = () => {
  isEditing.value = false;
  selectedCategory.value = null;
  resetForm();
  isModalOpen.value = true;
};

const openEditModal = (category) => {
  isEditing.value = true;
  selectedCategory.value = category;

  form.type = category.type;
  form.name = category.name;
  form.description = category.description || '';
  form.icon = category.icon || 'fas fa-tag';
  form.color = category.color || '#083433';

  isModalOpen.value = true;
};

const closeModal = () => {
  isModalOpen.value = false;
  resetForm();
};

const validateForm = () => {
  errors.name = '';

  if (!form.name.trim()) {
    errors.name = 'Category name is required';
    return false;
  }

  return true;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  saving.value = true;

  try {
    const data = {
      type: form.type,
      name: form.name.trim(),
      description: form.description.trim(),
      icon: form.icon,
      color: form.color
    };

    if (isEditing.value) {
      await categoriesStore.updateCategory(selectedCategory.value.id, data);
      notificationsStore.success('Category updated successfully');
    } else {
      await categoriesStore.createCategory(data);
      notificationsStore.success('Category added successfully');
    }

    closeModal();
    await categoriesStore.fetchCategories();
  } catch (error) {
    notificationsStore.error(error.message || 'Failed to save category');
  } finally {
    saving.value = false;
  }
};

const confirmDelete = () => {
  showDeleteConfirm.value = true;
};

const handleDelete = async () => {
  deleting.value = true;

  try {
    await categoriesStore.deleteCategory(selectedCategory.value.id);
    notificationsStore.success('Category deleted successfully');
    showDeleteConfirm.value = false;
    closeModal();
    await categoriesStore.fetchCategories();
  } catch (error) {
    notificationsStore.error(error.message || 'Failed to delete category');
  } finally {
    deleting.value = false;
  }
};

// Lifecycle
onMounted(async () => {
  try {
    await categoriesStore.fetchCategories();
  } catch (error) {
    notificationsStore.error('Failed to load categories');
  } finally {
    loading.value = false;
  }
});
</script>

<style lang="scss" scoped>
.categories-view {
  padding: $spacing-6;
  max-width: 1200px;
  margin: 0 auto;

  &__header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    margin-bottom: $spacing-6;
    gap: $spacing-4;

    @media (max-width: 640px) {
      flex-direction: column;
    }
  }

  &__title-section {
    flex: 1;
  }

  &__title {
    font-family: $font-heading;
    font-size: $font-size-2xl;
    font-weight: $font-weight-bold;
    color: $primary;
    margin: 0 0 $spacing-1;
  }

  &__subtitle {
    font-size: $font-size-base;
    color: $gray-500;
    margin: 0;
  }

  &__tabs {
    display: flex;
    gap: $spacing-2;
    padding: $spacing-1;
    background-color: $gray-100;
    border-radius: $radius-lg;
    margin-bottom: $spacing-6;
    width: fit-content;
  }

  &__tab {
    display: flex;
    align-items: center;
    gap: $spacing-2;
    padding: $spacing-3 $spacing-5;
    border: none;
    border-radius: $radius-md;
    background-color: transparent;
    color: $gray-600;
    font-weight: $font-weight-medium;
    cursor: pointer;
    transition: all $transition-fast;

    &:hover {
      color: $gray-800;
    }

    &--active {
      background-color: white;
      color: $primary;
      box-shadow: $shadow-sm;
    }
  }

  &__tab-count {
    background-color: $gray-200;
    padding: $spacing-1 $spacing-2;
    border-radius: $radius-full;
    font-size: $font-size-xs;

    .categories-view__tab--active & {
      background-color: rgba($primary, 0.1);
      color: $primary;
    }
  }

  &__loading {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: $spacing-12;
    gap: $spacing-3;
    color: $gray-500;

    i {
      font-size: $font-size-2xl;
      color: $accent;
    }
  }

  &__grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: $spacing-4;

    @media (max-width: 1024px) {
      grid-template-columns: repeat(2, 1fr);
    }

    @media (max-width: 640px) {
      grid-template-columns: 1fr;
    }
  }
}

// Category Card
.category-card {
  display: flex;
  align-items: center;
  gap: $spacing-4;
  padding: $spacing-4;
  background-color: white;
  border: 1px solid $gray-200;
  border-radius: $radius-lg;
  cursor: pointer;
  transition: all $transition-base;

  &:hover {
    border-color: $gray-300;
    box-shadow: $shadow-md;
    transform: translateY(-2px);
  }

  &__icon {
    width: 48px;
    height: 48px;
    border-radius: $radius-lg;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-size: $font-size-lg;
    flex-shrink: 0;
  }

  &__info {
    flex: 1;
    min-width: 0;
  }

  &__name {
    font-size: $font-size-base;
    font-weight: $font-weight-semibold;
    color: $gray-800;
    margin: 0 0 $spacing-1;
  }

  &__description {
    font-size: $font-size-sm;
    color: $gray-500;
    margin: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &__stats {
    text-align: right;
  }

  &__count {
    font-size: $font-size-xs;
    color: $gray-500;
  }
}

// Category Form
.category-form {
  display: flex;
  flex-direction: column;
  gap: $spacing-4;

  &__type-toggle {
    display: flex;
    gap: $spacing-2;
    padding: $spacing-1;
    background-color: $gray-100;
    border-radius: $radius-lg;
  }

  &__type-btn {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: $spacing-2;
    padding: $spacing-3;
    border: none;
    border-radius: $radius-md;
    background-color: transparent;
    color: $gray-600;
    font-weight: $font-weight-medium;
    cursor: pointer;
    transition: all $transition-fast;

    &:hover {
      color: $gray-800;
    }

    &--active {
      background-color: white;
      color: $primary;
      box-shadow: $shadow-sm;
    }
  }

  &__field {
    display: flex;
    flex-direction: column;
    gap: $spacing-2;
  }

  &__label {
    font-size: $font-size-sm;
    font-weight: $font-weight-medium;
    color: $gray-700;
  }

  &__icons {
    display: flex;
    flex-wrap: wrap;
    gap: $spacing-2;
  }

  &__icon-btn {
    width: 40px;
    height: 40px;
    border: 1px solid $gray-200;
    border-radius: $radius-md;
    background-color: white;
    color: $gray-600;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all $transition-fast;

    &:hover {
      border-color: $primary;
      color: $primary;
    }

    &--active {
      border-color: $primary;
      background-color: rgba($primary, 0.1);
      color: $primary;
    }
  }

  &__colors {
    display: flex;
    flex-wrap: wrap;
    gap: $spacing-2;
  }

  &__color-btn {
    width: 36px;
    height: 36px;
    border: 2px solid transparent;
    border-radius: $radius-full;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    transition: all $transition-fast;

    &:hover {
      transform: scale(1.1);
    }

    &--active {
      border-color: $gray-800;
      box-shadow: 0 0 0 2px white, 0 0 0 4px currentColor;
    }
  }

  &__preview {
    padding-top: $spacing-4;
    border-top: 1px solid $gray-100;
  }

  &__preview-card {
    display: flex;
    align-items: center;
    gap: $spacing-3;
    padding: $spacing-3;
    background-color: $gray-50;
    border-radius: $radius-lg;
  }

  &__preview-icon {
    width: 40px;
    height: 40px;
    border-radius: $radius-lg;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-size: $font-size-base;
  }

  &__preview-name {
    font-weight: $font-weight-medium;
    color: $gray-800;
  }
}
</style>
