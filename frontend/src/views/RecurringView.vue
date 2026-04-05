<template>
  <div class="recurring-view">
    <!-- Header -->
    <header class="recurring-view__header">
      <div class="recurring-view__title-section">
        <h1 class="recurring-view__title">Recurring Transactions</h1>
        <p class="recurring-view__subtitle">Automate your regular income and expenses</p>
      </div>
      <BaseButton @click="openAddModal">
        <i class="fas fa-plus"></i>
        Add Recurring
      </BaseButton>
    </header>

    <!-- Summary -->
    <div class="recurring-view__summary">
      <StatCard
        label="Monthly Income"
        :value="monthlyRecurringIncome"
        icon="fas fa-arrow-down"
        iconColor="#22c55e"
        type="currency"
      />
      <StatCard
        label="Monthly Expenses"
        :value="monthlyRecurringExpense"
        icon="fas fa-arrow-up"
        iconColor="#ef4444"
        type="currency"
      />
      <StatCard
        label="Net Monthly"
        :value="netMonthly"
        icon="fas fa-balance-scale"
        iconColor="#d99a48"
        type="currency"
      />
      <StatCard
        label="Active Recurring"
        :value="activeRecurring.length"
        icon="fas fa-sync-alt"
        iconColor="#083433"
        type="number"
      />
    </div>

    <!-- Recurring List -->
    <BaseCard>
      <template #header>
        <div class="recurring-view__list-header">
          <h3 class="recurring-view__list-title">Active Recurring Transactions</h3>
        </div>
      </template>

      <div v-if="loading" class="recurring-view__loading">
        <i class="fas fa-spinner fa-spin"></i>
        <span>Loading recurring transactions...</span>
      </div>

      <div v-else-if="recurring.length" class="recurring-view__list">
        <div
          v-for="item in recurring"
          :key="item.id"
          class="recurring-item"
          :class="{ 'recurring-item--inactive': !item.isActive }"
          @click="openEditModal(item)"
        >
          <div
            class="recurring-item__icon"
            :class="item.type === 'income' ? 'recurring-item__icon--income' : 'recurring-item__icon--expense'"
          >
            <i :class="item.category?.icon || 'fas fa-tag'"></i>
          </div>

          <div class="recurring-item__info">
            <h4 class="recurring-item__name">{{ item.name || item.description }}</h4>
            <div class="recurring-item__meta">
              <span class="recurring-item__category">{{ item.category?.name || 'No category' }}</span>
              <span class="recurring-item__separator">•</span>
              <span class="recurring-item__frequency">{{ formatFrequency(item) }}</span>
              <span v-if="item.nextOccurrence" class="recurring-item__separator">•</span>
              <span v-if="item.nextOccurrence" class="recurring-item__next">
                Next: {{ formatDate(item.nextOccurrence) }}
              </span>
            </div>
          </div>

          <div class="recurring-item__amount" :class="item.type === 'income' ? 'recurring-item__amount--income' : 'recurring-item__amount--expense'">
            {{ item.type === 'income' ? '+' : '-' }}{{ formatCurrency(item.amount) }}
          </div>

          <span
            v-if="!item.isActive"
            class="recurring-item__badge"
          >
            Paused
          </span>
        </div>
      </div>

      <EmptyState
        v-else
        icon="fas fa-sync-alt"
        title="No recurring transactions"
        description="Set up recurring transactions for regular income and expenses"
        size="medium"
      >
        <BaseButton @click="openAddModal">
          <i class="fas fa-plus"></i>
          Add Recurring
        </BaseButton>
      </EmptyState>
    </BaseCard>

    <!-- Add/Edit Modal -->
    <BaseModal
      v-model="isModalOpen"
      :title="isEditing ? 'Edit Recurring Transaction' : 'Add Recurring Transaction'"
      size="medium"
    >
      <form @submit.prevent="handleSubmit" class="recurring-form">
        <!-- Transaction Type -->
        <div class="recurring-form__type-toggle">
          <button
            type="button"
            class="recurring-form__type-btn"
            :class="{ 'recurring-form__type-btn--active': form.type === 'expense' }"
            @click="form.type = 'expense'"
          >
            <i class="fas fa-arrow-up"></i>
            Expense
          </button>
          <button
            type="button"
            class="recurring-form__type-btn"
            :class="{ 'recurring-form__type-btn--active': form.type === 'income' }"
            @click="form.type = 'income'"
          >
            <i class="fas fa-arrow-down"></i>
            Income
          </button>
        </div>

        <BaseInput
          v-model="form.amount"
          label="Amount"
          type="number"
          placeholder="0.00"
          prefixIcon="fas fa-money-bill"
          :error="errors.amount"
          required
        />

        <CategoryPicker
          v-model="form.categoryId"
          :categories="filteredCategories"
          :type="form.type"
          label="Category"
          :error="errors.categoryId"
          required
        />

        <AccountPicker
          v-model="form.accountId"
          :accounts="accounts"
          label="Account"
          :error="errors.accountId"
          required
        />

        <BaseInput
          v-model="form.description"
          label="Description"
          placeholder="e.g., Monthly Rent, Salary"
          :error="errors.description"
          required
        />

        <div class="recurring-form__row">
          <BaseSelect
            v-model="form.frequency"
            label="Frequency"
            :options="frequencyOptions"
          />
          <BaseInput
            v-model="form.interval"
            label="Every"
            type="number"
            min="1"
            :hint="intervalHint"
          />
        </div>

        <div class="recurring-form__row">
          <DatePicker
            v-model="form.startDate"
            label="Start Date"
            :error="errors.startDate"
            required
          />
          <DatePicker
            v-model="form.endDate"
            label="End Date (Optional)"
            hint="Leave empty for no end date"
          />
        </div>

        <div class="recurring-form__checkbox">
          <label class="recurring-form__checkbox-label">
            <input
              type="checkbox"
              v-model="form.isActive"
            />
            <span>Active</span>
          </label>
        </div>
      </form>

      <template #footer>
        <BaseButton variant="ghost" @click="closeModal">Cancel</BaseButton>
        <BaseButton
          v-if="isEditing"
          variant="danger"
          @click="confirmDelete"
        >
          Delete
        </BaseButton>
        <BaseButton @click="handleSubmit" :loading="saving" :disabled="isEditing && !hasChanges">
          {{ isEditing ? 'Update' : 'Add' }} Recurring
        </BaseButton>
      </template>
    </BaseModal>

    <!-- Delete Confirmation -->
    <ConfirmDialog
      v-model="showDeleteConfirm"
      title="Delete Recurring Transaction"
      message="Are you sure you want to delete this recurring transaction? Future transactions will no longer be created automatically."
      icon="fas fa-trash-alt"
      type="danger"
      confirmText="Delete"
      :loading="deleting"
      @confirm="handleDelete"
    />
  </div>
</template>

<script setup>
import { ref, computed, reactive, watch, onMounted } from 'vue';
import { format } from 'date-fns';
import { useCategoriesStore } from '@/stores/categories';
import { useAccountsStore } from '@/stores/accounts';
import { useSettingsStore } from '@/stores/settings';
import { useNotificationsStore } from '@/stores/notifications';
import api from '@/services/api';

import BaseButton from '@/components/ui/BaseButton.vue';
import BaseCard from '@/components/ui/BaseCard.vue';
import BaseInput from '@/components/ui/BaseInput.vue';
import BaseSelect from '@/components/ui/BaseSelect.vue';
import BaseModal from '@/components/ui/BaseModal.vue';
import DatePicker from '@/components/ui/DatePicker.vue';
import StatCard from '@/components/ui/StatCard.vue';
import EmptyState from '@/components/ui/EmptyState.vue';
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue';
import CategoryPicker from '@/components/ui/CategoryPicker.vue';
import AccountPicker from '@/components/ui/AccountPicker.vue';

const categoriesStore = useCategoriesStore();
const accountsStore = useAccountsStore();
const settingsStore = useSettingsStore();
const notificationsStore = useNotificationsStore();

// State
const loading = ref(true);
const saving = ref(false);
const deleting = ref(false);
const isModalOpen = ref(false);
const showDeleteConfirm = ref(false);
const isEditing = ref(false);
const selectedItem = ref(null);
const recurring = ref([]);

const form = reactive({
  type: 'expense',
  amount: '',
  categoryId: '',
  accountId: '',
  description: '',
  frequency: 'monthly',
  interval: 1,
  startDate: format(new Date(), 'yyyy-MM-dd'),
  endDate: '',
  isActive: true
});

const errors = reactive({
  amount: '',
  categoryId: '',
  accountId: '',
  description: '',
  startDate: ''
});

// Options
const frequencyOptions = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' }
];

// Computed
const categories = computed(() => categoriesStore.categories);
const accounts = computed(() => accountsStore.activeAccounts);

const filteredCategories = computed(() =>
  form.type ? categories.value.filter(c => c.type === form.type) : categories.value
);

const activeRecurring = computed(() =>
  recurring.value.filter(r => r.isActive)
);

const monthlyRecurringIncome = computed(() => {
  return activeRecurring.value
    .filter(r => r.type === 'income')
    .reduce((sum, r) => sum + getMonthlyAmount(r), 0);
});

const monthlyRecurringExpense = computed(() => {
  return activeRecurring.value
    .filter(r => r.type === 'expense')
    .reduce((sum, r) => sum + getMonthlyAmount(r), 0);
});

const netMonthly = computed(() =>
  monthlyRecurringIncome.value - monthlyRecurringExpense.value
);

const hasChanges = computed(() => {
  if (!isEditing.value || !selectedItem.value) return true;

  const originalStartDate = selectedItem.value.startDate ? format(new Date(selectedItem.value.startDate), 'yyyy-MM-dd') : '';
  const originalEndDate = selectedItem.value.endDate ? format(new Date(selectedItem.value.endDate), 'yyyy-MM-dd') : '';

  return (
    form.type !== selectedItem.value.type ||
    parseFloat(form.amount) !== selectedItem.value.amount ||
    form.categoryId !== (selectedItem.value.category?.id || '') ||
    form.accountId !== (selectedItem.value.account?.id || '') ||
    form.description !== (selectedItem.value.description || selectedItem.value.name || '') ||
    form.frequency !== selectedItem.value.frequency ||
    parseInt(form.interval) !== (selectedItem.value.intervalValue || 1) ||
    form.startDate !== originalStartDate ||
    form.endDate !== originalEndDate ||
    form.isActive !== selectedItem.value.isActive
  );
});

const intervalHint = computed(() => {
  const freq = form.frequency;
  const interval = form.interval || 1;
  const units = {
    daily: interval === 1 ? 'day' : 'days',
    weekly: interval === 1 ? 'week' : 'weeks',
    monthly: interval === 1 ? 'month' : 'months',
    yearly: interval === 1 ? 'year' : 'years'
  };
  return `Every ${interval} ${units[freq]}`;
});

// Methods
const formatCurrency = (amount) => settingsStore.formatCurrency(amount);

const formatDate = (dateStr) => {
  return format(new Date(dateStr), 'MMM d, yyyy');
};

const formatFrequency = (item) => {
  const freq = item.frequency;
  const interval = item.intervalValue || item.interval || 1;

  if (interval === 1) {
    return freq.charAt(0).toUpperCase() + freq.slice(1);
  }

  const units = {
    daily: 'days',
    weekly: 'weeks',
    monthly: 'months',
    yearly: 'years'
  };

  return `Every ${interval} ${units[freq]}`;
};

const getMonthlyAmount = (item) => {
  const amount = item.amount;
  const interval = item.intervalValue || item.interval || 1;

  switch (item.frequency) {
    case 'daily':
      return (amount / interval) * 30;
    case 'weekly':
      return (amount / interval) * 4.33;
    case 'monthly':
      return amount / interval;
    case 'yearly':
      return amount / (interval * 12);
    default:
      return amount;
  }
};

const fetchRecurring = async () => {
  try {
    const response = await api.get('/recurring');
    // response is already { success: true, data: [...] } after interceptor
    recurring.value = response.data || [];
  } catch (error) {
    console.error('Failed to fetch recurring:', error);
    notificationsStore.error(error.message || 'Failed to load recurring transactions');
  }
};

const resetForm = () => {
  form.type = 'expense';
  form.amount = '';
  form.categoryId = '';
  form.accountId = '';
  form.description = '';
  form.frequency = 'monthly';
  form.interval = 1;
  form.startDate = format(new Date(), 'yyyy-MM-dd');
  form.endDate = '';
  form.isActive = true;

  Object.keys(errors).forEach(key => errors[key] = '');
};

const openAddModal = () => {
  isEditing.value = false;
  selectedItem.value = null;
  resetForm();
  isModalOpen.value = true;
};

const openEditModal = (item) => {
  isEditing.value = true;
  selectedItem.value = item;

  form.type = item.type;
  form.amount = item.amount;
  form.categoryId = item.category?.id || '';
  form.accountId = item.account?.id || '';
  form.description = item.description || item.name || '';
  form.frequency = item.frequency;
  form.interval = item.intervalValue || 1;
  // Convert date to yyyy-MM-dd format for date input
  form.startDate = item.startDate ? format(new Date(item.startDate), 'yyyy-MM-dd') : '';
  form.endDate = item.endDate ? format(new Date(item.endDate), 'yyyy-MM-dd') : '';
  form.isActive = item.isActive;

  isModalOpen.value = true;
};

const closeModal = () => {
  isModalOpen.value = false;
  resetForm();
};

const validateForm = () => {
  let valid = true;
  Object.keys(errors).forEach(key => errors[key] = '');

  if (!form.amount || parseFloat(form.amount) <= 0) {
    errors.amount = 'Please enter a valid amount';
    valid = false;
  }

  if (!form.categoryId) {
    errors.categoryId = 'Please select a category';
    valid = false;
  }

  if (!form.accountId) {
    errors.accountId = 'Please select an account';
    valid = false;
  }

  if (!form.description.trim()) {
    errors.description = 'Please enter a description';
    valid = false;
  }

  if (!form.startDate) {
    errors.startDate = 'Please select a start date';
    valid = false;
  }

  return valid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  saving.value = true;

  try {
    const data = {
      type: form.type,
      amount: parseFloat(form.amount),
      category_id: form.categoryId || null,
      account_id: form.accountId,
      name: form.description.trim(),
      description: form.description.trim(),
      frequency: form.frequency,
      interval_value: parseInt(form.interval) || 1,
      start_date: form.startDate,  // Already in yyyy-MM-dd format from date input
      end_date: form.endDate || null,  // Already in yyyy-MM-dd format from date input
      is_active: form.isActive
    };

    if (isEditing.value) {
      await api.put(`/recurring/${selectedItem.value.id}`, data);
      notificationsStore.success('Recurring transaction updated');
    } else {
      await api.post('/recurring', data);
      notificationsStore.success('Recurring transaction created');
    }

    closeModal();
    await fetchRecurring();
  } catch (error) {
    notificationsStore.error(error.message || 'Failed to save recurring transaction');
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
    await api.delete(`/recurring/${selectedItem.value.id}`);
    notificationsStore.success('Recurring transaction deleted');
    showDeleteConfirm.value = false;
    closeModal();
    await fetchRecurring();
  } catch (error) {
    notificationsStore.error(error.message || 'Failed to delete recurring transaction');
  } finally {
    deleting.value = false;
  }
};

// Watch type changes
watch(() => form.type, () => {
  const currentCategory = categories.value.find(c => c.id === form.categoryId);
  if (currentCategory && currentCategory.type !== form.type) {
    form.categoryId = '';
  }
});

// Lifecycle
onMounted(async () => {
  try {
    await Promise.all([
      fetchRecurring(),
      categoriesStore.fetchCategories(),
      accountsStore.fetchAccounts()
    ]);
  } catch (error) {
    notificationsStore.error('Failed to load data');
  } finally {
    loading.value = false;
  }
});
</script>

<style lang="scss" scoped>
.recurring-view {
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

  &__list-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  &__list-title {
    font-family: $font-heading;
    font-size: $font-size-lg;
    font-weight: $font-weight-semibold;
    color: $primary;
    margin: 0;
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

  &__list {
    display: flex;
    flex-direction: column;
  }
}

// Recurring Item
.recurring-item {
  display: flex;
  align-items: center;
  gap: $spacing-4;
  padding: $spacing-4;
  border-bottom: 1px solid $gray-100;
  cursor: pointer;
  transition: background-color $transition-fast;

  &:last-child {
    border-bottom: none;
  }

  &:hover {
    background-color: $gray-50;
  }

  &--inactive {
    opacity: 0.6;
  }

  &__icon {
    width: 44px;
    height: 44px;
    border-radius: $radius-lg;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-size: $font-size-lg;
    flex-shrink: 0;

    &--income {
      background-color: $success;
    }

    &--expense {
      background-color: $danger;
    }
  }

  &__info {
    flex: 1;
    min-width: 0;
  }

  &__name {
    font-size: $font-size-base;
    font-weight: $font-weight-medium;
    color: $gray-800;
    margin: 0 0 $spacing-1;
  }

  &__meta {
    display: flex;
    align-items: center;
    gap: $spacing-2;
    font-size: $font-size-sm;
    color: $gray-500;
    flex-wrap: wrap;
  }

  &__separator {
    color: $gray-300;
  }

  &__amount {
    font-family: $font-heading;
    font-size: $font-size-lg;
    font-weight: $font-weight-bold;

    &--income {
      color: $success;
    }

    &--expense {
      color: $danger;
    }
  }

  &__badge {
    padding: $spacing-1 $spacing-2;
    background-color: $gray-200;
    border-radius: $radius-full;
    font-size: $font-size-xs;
    color: $gray-600;
    margin-left: $spacing-2;
  }
}

// Recurring Form
.recurring-form {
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

  &__row {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: $spacing-4;
  }

  &__checkbox {
    padding-top: $spacing-2;
  }

  &__checkbox-label {
    display: flex;
    align-items: center;
    gap: $spacing-2;
    cursor: pointer;

    input[type="checkbox"] {
      width: 18px;
      height: 18px;
      accent-color: $primary;
    }

    span {
      font-size: $font-size-sm;
      color: $gray-700;
    }
  }
}
</style>
