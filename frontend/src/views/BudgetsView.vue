<template>
  <div class="budgets-view">
    <!-- Header -->
    <header class="budgets-view__header">
      <div class="budgets-view__title-section">
        <h1 class="budgets-view__title">Budgets</h1>
        <p class="budgets-view__subtitle">Set and track your spending limits</p>
      </div>
      <BaseButton @click="openAddModal">
        <i class="fas fa-plus"></i>
        Create Budget
      </BaseButton>
    </header>

    <!-- Period Selector -->
    <div class="budgets-view__period">
      <button
        class="budgets-view__period-btn"
        @click="previousMonth"
      >
        <i class="fas fa-chevron-left"></i>
      </button>
      <span class="budgets-view__period-label">{{ periodLabel }}</span>
      <button
        class="budgets-view__period-btn"
        @click="nextMonth"
        :disabled="isCurrentMonth"
      >
        <i class="fas fa-chevron-right"></i>
      </button>
    </div>

    <!-- Summary Cards -->
    <div class="budgets-view__summary">
      <StatCard
        label="Total Budget"
        :value="summaryStats.totalBudget"
        icon="fas fa-bullseye"
        iconColor="#083433"
        type="currency"
      />
      <StatCard
        label="Total Spent"
        :value="summaryStats.totalSpent"
        icon="fas fa-shopping-cart"
        iconColor="#ef4444"
        type="currency"
      />
      <StatCard
        label="Remaining"
        :value="summaryStats.remaining"
        icon="fas fa-wallet"
        iconColor="#22c55e"
        type="currency"
      />
      <StatCard
        label="Overall Progress"
        :value="summaryStats.overallProgress"
        icon="fas fa-chart-pie"
        iconColor="#d99a48"
        type="percentage"
      />
    </div>

    <!-- Budget List -->
    <div class="budgets-view__grid">
      <div v-if="loading" class="budgets-view__loading">
        <i class="fas fa-spinner fa-spin"></i>
        <span>Loading budgets...</span>
      </div>

      <template v-else-if="budgets.length">
        <BudgetCard
          v-for="budget in budgets"
          :key="budget.id"
          :budget="budget"
          :showActions="true"
          @click="openEditModal(budget)"
        >
          <template #actions>
            <BaseButton
              variant="ghost"
              size="small"
              @click.stop="openEditModal(budget)"
            >
              <i class="fas fa-edit"></i>
              Edit
            </BaseButton>
            <BaseButton
              variant="ghost"
              size="small"
              @click.stop="confirmDelete(budget)"
            >
              <i class="fas fa-trash"></i>
              Delete
            </BaseButton>
          </template>
        </BudgetCard>
      </template>

      <EmptyState
        v-else
        icon="fas fa-bullseye"
        title="No budgets for this period"
        description="Create budgets to track your spending by category"
        size="large"
      >
        <BaseButton @click="openAddModal">
          <i class="fas fa-plus"></i>
          Create Budget
        </BaseButton>
      </EmptyState>
    </div>

    <!-- Add/Edit Budget Modal -->
    <BaseModal
      v-model="isModalOpen"
      :title="isEditing ? 'Edit Budget' : 'Create Budget'"
      size="medium"
    >
      <form @submit.prevent="handleSubmit" class="budget-form">
        <CategoryPicker
          v-model="form.categoryId"
          :categories="expenseCategories"
          type="expense"
          label="Category"
          placeholder="Select expense category"
          :error="errors.categoryId"
          required
        />

        <BaseInput
          v-model="form.amount"
          label="Budget Amount"
          type="number"
          placeholder="0.00"
          prefixIcon="fas fa-money-bill"
          :error="errors.amount"
          required
        />

        <BaseSelect
          v-model="form.periodType"
          label="Period Type"
          :options="periodTypeOptions"
          :error="errors.periodType"
          required
        />

        <div class="budget-form__row">
          <BaseSelect
            v-model="form.budgetMonth"
            label="Month"
            :options="monthOptions"
            :disabled="form.periodType === 'yearly'"
          />
          <BaseSelect
            v-model="form.budgetYear"
            label="Year"
            :options="yearOptions"
          />
        </div>

        <BaseInput
          v-model="form.warningThreshold"
          label="Warning Threshold (%)"
          type="number"
          placeholder="80"
          hint="You'll be warned when spending reaches this percentage"
          min="1"
          max="100"
        />
      </form>

      <template #footer>
        <BaseButton variant="ghost" @click="closeModal">Cancel</BaseButton>
        <BaseButton @click="handleSubmit" :loading="saving" :disabled="isEditing && !hasChanges">
          {{ isEditing ? 'Update' : 'Create' }} Budget
        </BaseButton>
      </template>
    </BaseModal>

    <!-- Delete Confirmation -->
    <ConfirmDialog
      v-model="showDeleteConfirm"
      title="Delete Budget"
      message="Are you sure you want to delete this budget? This action cannot be undone."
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
import { format, addMonths, subMonths, isSameMonth } from 'date-fns';
import { useBudgetsStore } from '@/stores/budgets';
import { useCategoriesStore } from '@/stores/categories';
import { useSettingsStore } from '@/stores/settings';
import { useNotificationsStore } from '@/stores/notifications';

import BaseButton from '@/components/ui/BaseButton.vue';
import BaseCard from '@/components/ui/BaseCard.vue';
import BaseInput from '@/components/ui/BaseInput.vue';
import BaseSelect from '@/components/ui/BaseSelect.vue';
import BaseModal from '@/components/ui/BaseModal.vue';
import StatCard from '@/components/ui/StatCard.vue';
import EmptyState from '@/components/ui/EmptyState.vue';
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue';
import CategoryPicker from '@/components/ui/CategoryPicker.vue';
import BudgetCard from '@/components/budgets/BudgetCard.vue';

const budgetsStore = useBudgetsStore();
const categoriesStore = useCategoriesStore();
const settingsStore = useSettingsStore();
const notificationsStore = useNotificationsStore();

// State
const loading = ref(true);
const saving = ref(false);
const deleting = ref(false);
const isModalOpen = ref(false);
const showDeleteConfirm = ref(false);
const isEditing = ref(false);
const selectedBudget = ref(null);
const currentDate = ref(new Date());

const form = reactive({
  categoryId: '',
  amount: '',
  periodType: 'monthly',
  budgetMonth: new Date().getMonth() + 1,
  budgetYear: new Date().getFullYear(),
  warningThreshold: 80
});

const errors = reactive({
  categoryId: '',
  amount: '',
  periodType: ''
});

// Options
const periodTypeOptions = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' }
];

const monthOptions = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' }
];

const yearOptions = computed(() => {
  const currentYear = new Date().getFullYear();
  const years = [];
  for (let i = currentYear - 2; i <= currentYear + 1; i++) {
    years.push({ value: i, label: i.toString() });
  }
  return years;
});

// Computed
const periodLabel = computed(() => format(currentDate.value, 'MMMM yyyy'));

const isCurrentMonth = computed(() =>
  isSameMonth(currentDate.value, new Date())
);

const expenseCategories = computed(() =>
  categoriesStore.categories.filter(c => c.type === 'expense')
);

const budgets = computed(() => {
  const month = currentDate.value.getMonth() + 1;
  const year = currentDate.value.getFullYear();

  return budgetsStore.budgets.filter(b =>
    b.budgetMonth === month && b.budgetYear === year
  );
});

const summaryStats = computed(() => {
  const totalBudget = budgets.value.reduce((sum, b) => sum + b.amount, 0);
  const totalSpent = budgets.value.reduce((sum, b) => sum + (b.spending?.spent || 0), 0);
  const remaining = totalBudget - totalSpent;
  const overallProgress = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;

  return {
    totalBudget,
    totalSpent,
    remaining,
    overallProgress
  };
});

const hasChanges = computed(() => {
  if (!isEditing.value || !selectedBudget.value) return true;

  return (
    form.categoryId !== (selectedBudget.value.category?.id || '') ||
    parseFloat(form.amount) !== selectedBudget.value.amount ||
    form.periodType !== selectedBudget.value.periodType ||
    form.budgetMonth !== selectedBudget.value.budgetMonth ||
    form.budgetYear !== selectedBudget.value.budgetYear ||
    parseInt(form.warningThreshold) !== selectedBudget.value.warningThreshold
  );
});

// Methods
const previousMonth = () => {
  currentDate.value = subMonths(currentDate.value, 1);
};

const nextMonth = () => {
  if (!isCurrentMonth.value) {
    currentDate.value = addMonths(currentDate.value, 1);
  }
};

const resetForm = () => {
  form.categoryId = '';
  form.amount = '';
  form.periodType = 'monthly';
  form.budgetMonth = currentDate.value.getMonth() + 1;
  form.budgetYear = currentDate.value.getFullYear();
  form.warningThreshold = 80;

  Object.keys(errors).forEach(key => errors[key] = '');
};

const openAddModal = () => {
  isEditing.value = false;
  selectedBudget.value = null;
  resetForm();
  isModalOpen.value = true;
};

const openEditModal = (budget) => {
  isEditing.value = true;
  selectedBudget.value = budget;

  form.categoryId = budget.category?.id || '';
  form.amount = budget.amount;
  form.periodType = budget.periodType;
  form.budgetMonth = budget.budgetMonth;
  form.budgetYear = budget.budgetYear;
  form.warningThreshold = budget.warningThreshold;

  isModalOpen.value = true;
};

const closeModal = () => {
  isModalOpen.value = false;
  resetForm();
};

const validateForm = () => {
  let valid = true;
  Object.keys(errors).forEach(key => errors[key] = '');

  if (!form.categoryId) {
    errors.categoryId = 'Please select a category';
    valid = false;
  }

  if (!form.amount || parseFloat(form.amount) <= 0) {
    errors.amount = 'Please enter a valid amount';
    valid = false;
  }

  if (!form.periodType) {
    errors.periodType = 'Please select a period type';
    valid = false;
  }

  return valid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  saving.value = true;

  try {
    const data = {
      categoryId: form.categoryId,
      amount: parseFloat(form.amount),
      periodType: form.periodType,
      budgetMonth: form.periodType === 'monthly' ? form.budgetMonth : null,
      budgetYear: form.budgetYear,
      warningThreshold: parseInt(form.warningThreshold) || 80
    };

    if (isEditing.value) {
      await budgetsStore.updateBudget(selectedBudget.value.id, data);
      notificationsStore.success('Budget updated successfully');
    } else {
      await budgetsStore.createBudget(data);
      notificationsStore.success('Budget created successfully');
    }

    closeModal();
    await budgetsStore.fetchBudgets();
  } catch (error) {
    notificationsStore.error(error.message || 'Failed to save budget');
  } finally {
    saving.value = false;
  }
};

const confirmDelete = (budget) => {
  selectedBudget.value = budget;
  showDeleteConfirm.value = true;
};

const handleDelete = async () => {
  deleting.value = true;

  try {
    await budgetsStore.deleteBudget(selectedBudget.value.id);
    notificationsStore.success('Budget deleted successfully');
    showDeleteConfirm.value = false;
    await budgetsStore.fetchBudgets();
  } catch (error) {
    notificationsStore.error(error.message || 'Failed to delete budget');
  } finally {
    deleting.value = false;
  }
};

// Lifecycle
onMounted(async () => {
  try {
    await Promise.all([
      budgetsStore.fetchBudgets(),
      categoriesStore.fetchCategories()
    ]);
  } catch (error) {
    notificationsStore.error('Failed to load data');
  } finally {
    loading.value = false;
  }
});
</script>

<style lang="scss" scoped>
.budgets-view {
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

  &__period {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: $spacing-4;
    margin-bottom: $spacing-6;
  }

  &__period-btn {
    width: 40px;
    height: 40px;
    border-radius: $radius-full;
    border: 1px solid $gray-300;
    background-color: white;
    color: $gray-600;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all $transition-fast;

    &:hover:not(:disabled) {
      border-color: $primary;
      color: $primary;
    }

    &:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
  }

  &__period-label {
    font-family: $font-heading;
    font-size: $font-size-xl;
    font-weight: $font-weight-semibold;
    color: $primary;
    min-width: 200px;
    text-align: center;
  }

  &__summary {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: $spacing-4;
    margin-bottom: $spacing-6;

    @media (max-width: 1024px) {
      grid-template-columns: repeat(2, 1fr);
    }

    @media (max-width: 640px) {
      grid-template-columns: 1fr;
    }
  }

  &__grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: $spacing-4;

    @media (max-width: 768px) {
      grid-template-columns: 1fr;
    }
  }

  &__loading {
    grid-column: 1 / -1;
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

  // Center empty state across full grid width
  .empty-state {
    grid-column: 1 / -1;
  }
}

// Budget Form
.budget-form {
  display: flex;
  flex-direction: column;
  gap: $spacing-4;

  &__row {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: $spacing-4;
  }
}
</style>
