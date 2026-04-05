<template>
  <div class="transactions-view">
    <!-- Header -->
    <header class="transactions-view__header">
      <div class="transactions-view__title-section">
        <h1 class="transactions-view__title">Transactions</h1>
        <p class="transactions-view__subtitle">Track and manage your income and expenses</p>
      </div>
      <BaseButton @click="openAddModal">
        <i class="fas fa-plus"></i>
        Add Transaction
      </BaseButton>
    </header>

    <!-- Filters -->
    <BaseCard class="transactions-view__filters">
      <div class="transactions-view__filters-row">
        <BaseInput
          v-model="filters.search"
          placeholder="Search transactions..."
          prefixIcon="fas fa-search"
          size="small"
        />
        <BaseSelect
          v-model="filters.type"
          :options="typeOptions"
          placeholder="All Types"
          size="small"
        />
        <BaseSelect
          v-model="filters.category"
          :options="categoryOptions"
          placeholder="All Categories"
          size="small"
        />
        <BaseSelect
          v-model="filters.account"
          :options="accountOptions"
          placeholder="All Accounts"
          size="small"
        />
        <DatePicker
          v-model="filters.startDate"
          size="small"
        />
        <DatePicker
          v-model="filters.endDate"
          size="small"
        />
        <BaseButton variant="ghost" size="small" @click="clearFilters">
          <i class="fas fa-times"></i>
          Clear
        </BaseButton>
      </div>
    </BaseCard>

    <!-- Summary Cards -->
    <div class="transactions-view__summary">
      <StatCard
        label="Total Income"
        :value="summaryStats.income"
        icon="fas fa-arrow-down"
        iconColor="#22c55e"
        type="currency"
      />
      <StatCard
        label="Total Expenses"
        :value="summaryStats.expense"
        icon="fas fa-arrow-up"
        iconColor="#ef4444"
        type="currency"
      />
      <StatCard
        label="Net Balance"
        :value="summaryStats.net"
        icon="fas fa-balance-scale"
        iconColor="#083433"
        type="currency"
      />
      <StatCard
        label="Transactions"
        :value="filteredTransactions.length"
        icon="fas fa-receipt"
        iconColor="#d99a48"
        type="number"
      />
    </div>

    <!-- Transactions List -->
    <BaseCard class="transactions-view__list-card">
      <template #header>
        <div class="transactions-view__list-header">
          <span class="transactions-view__count">
            Showing {{ filteredTransactions.length }} transactions
          </span>
          <BaseSelect
            v-model="sortBy"
            :options="sortOptions"
            size="small"
          />
        </div>
      </template>

      <div v-if="loading" class="transactions-view__loading">
        <i class="fas fa-spinner fa-spin"></i>
        <span>Loading transactions...</span>
      </div>

      <div v-else-if="filteredTransactions.length" class="transactions-view__list">
        <template v-for="(group, date) in groupedTransactions" :key="date">
          <div class="transactions-view__date-header">
            <span class="transactions-view__date">{{ formatDateHeader(date) }}</span>
            <span class="transactions-view__date-total">
              {{ formatDateTotal(group) }}
            </span>
          </div>
          <TransactionItem
            v-for="transaction in group"
            :key="transaction.id"
            :transaction="transaction"
            :showCategory="true"
            @click="openEditModal(transaction)"
          />
        </template>
      </div>

      <EmptyState
        v-else
        icon="fas fa-receipt"
        title="No transactions found"
        :description="hasFilters ? 'Try adjusting your filters' : 'Start by adding your first transaction'"
      >
        <BaseButton v-if="!hasFilters" @click="openAddModal">
          <i class="fas fa-plus"></i>
          Add Transaction
        </BaseButton>
        <BaseButton v-else variant="secondary" @click="clearFilters">
          Clear Filters
        </BaseButton>
      </EmptyState>
    </BaseCard>

    <!-- Add/Edit Transaction Modal -->
    <BaseModal
      v-model="isModalOpen"
      :title="isEditing ? 'Edit Transaction' : 'Add Transaction'"
      size="medium"
    >
      <form @submit.prevent="handleSubmit" class="transaction-form">
        <!-- Transaction Type Toggle -->
        <div class="transaction-form__type-toggle">
          <button
            type="button"
            class="transaction-form__type-btn"
            :class="{ 'transaction-form__type-btn--active': form.type === 'expense' }"
            @click="form.type = 'expense'"
          >
            <i class="fas fa-arrow-up"></i>
            Expense
          </button>
          <button
            type="button"
            class="transaction-form__type-btn"
            :class="{ 'transaction-form__type-btn--active': form.type === 'income' }"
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
          placeholder="What was this for?"
        />

        <DatePicker
          v-model="form.transactionDate"
          label="Date"
          :error="errors.transactionDate"
          required
        />

        <BaseInput
          v-model="form.notes"
          label="Notes"
          placeholder="Additional notes (optional)"
        />
      </form>

      <template #footer>
        <BaseButton variant="ghost" @click="closeModal">Cancel</BaseButton>
        <BaseButton
          v-if="isEditing"
          variant="danger"
          @click="confirmDelete"
          :loading="deleting"
        >
          Delete
        </BaseButton>
        <BaseButton @click="handleSubmit" :loading="saving" :disabled="isEditing && !hasChanges">
          {{ isEditing ? 'Update' : 'Add' }} Transaction
        </BaseButton>
      </template>
    </BaseModal>

    <!-- Delete Confirmation -->
    <ConfirmDialog
      v-model="showDeleteConfirm"
      title="Delete Transaction"
      message="Are you sure you want to delete this transaction? This action cannot be undone."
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
import { useRoute, useRouter } from 'vue-router';
import { format, parseISO, isToday, isYesterday, startOfMonth, endOfMonth } from 'date-fns';
import { useTransactionsStore } from '@/stores/transactions';
import { useCategoriesStore } from '@/stores/categories';
import { useAccountsStore } from '@/stores/accounts';
import { useSettingsStore } from '@/stores/settings';
import { useNotificationsStore } from '@/stores/notifications';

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
import TransactionItem from '@/components/transactions/TransactionItem.vue';

const transactionsStore = useTransactionsStore();
const categoriesStore = useCategoriesStore();
const accountsStore = useAccountsStore();
const settingsStore = useSettingsStore();
const notificationsStore = useNotificationsStore();
const route = useRoute();
const router = useRouter();

// State
const loading = ref(true);
const saving = ref(false);
const deleting = ref(false);
const isModalOpen = ref(false);
const showDeleteConfirm = ref(false);
const isEditing = ref(false);
const selectedTransaction = ref(null);
const sortBy = ref('date_desc');

const filters = reactive({
  search: '',
  type: '',
  category: '',
  account: '',
  startDate: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
  endDate: format(endOfMonth(new Date()), 'yyyy-MM-dd')
});

const form = reactive({
  type: 'expense',
  amount: '',
  categoryId: '',
  accountId: '',
  description: '',
  transactionDate: format(new Date(), 'yyyy-MM-dd'),
  notes: ''
});

const errors = reactive({
  amount: '',
  categoryId: '',
  accountId: '',
  transactionDate: ''
});

// Options
const typeOptions = [
  { value: '', label: 'All Types' },
  { value: 'income', label: 'Income' },
  { value: 'expense', label: 'Expense' }
];

const sortOptions = [
  { value: 'date_desc', label: 'Newest First' },
  { value: 'date_asc', label: 'Oldest First' },
  { value: 'amount_desc', label: 'Highest Amount' },
  { value: 'amount_asc', label: 'Lowest Amount' }
];

// Computed
const categories = computed(() => categoriesStore.categories);
const accounts = computed(() => accountsStore.activeAccounts);

const filteredCategories = computed(() =>
  form.type ? categories.value.filter(c => c.type === form.type) : categories.value
);

const categoryOptions = computed(() => [
  { value: '', label: 'All Categories' },
  ...categories.value.map(c => ({ value: c.id, label: c.name }))
]);

const accountOptions = computed(() => [
  { value: '', label: 'All Accounts' },
  ...accounts.value.map(a => ({ value: a.id, label: a.name }))
]);

const hasFilters = computed(() =>
  filters.search || filters.type || filters.category || filters.account
);

const hasChanges = computed(() => {
  if (!isEditing.value || !selectedTransaction.value) return true;

  return (
    form.type !== selectedTransaction.value.type ||
    parseFloat(form.amount) !== selectedTransaction.value.amount ||
    form.categoryId !== (selectedTransaction.value.category?.id || '') ||
    form.accountId !== (selectedTransaction.value.account?.id || '') ||
    form.description !== (selectedTransaction.value.description || '') ||
    form.transactionDate !== format(new Date(selectedTransaction.value.transactionDate), 'yyyy-MM-dd') ||
    form.notes !== (selectedTransaction.value.notes || '')
  );
});

const filteredTransactions = computed(() => {
  let result = [...transactionsStore.transactions];

  if (filters.search) {
    const query = filters.search.toLowerCase();
    result = result.filter(t =>
      t.description?.toLowerCase().includes(query) ||
      t.category?.name?.toLowerCase().includes(query)
    );
  }

  if (filters.type) {
    result = result.filter(t => t.type === filters.type);
  }

  if (filters.category) {
    result = result.filter(t => t.category?.id === filters.category);
  }

  if (filters.account) {
    result = result.filter(t => t.account?.id === filters.account);
  }

  if (filters.startDate) {
    result = result.filter(t => t.transactionDate >= filters.startDate);
  }

  if (filters.endDate) {
    result = result.filter(t => t.transactionDate <= filters.endDate);
  }

  // Sort
  result.sort((a, b) => {
    switch (sortBy.value) {
      case 'date_asc':
        return new Date(a.transactionDate) - new Date(b.transactionDate);
      case 'amount_desc':
        return b.amount - a.amount;
      case 'amount_asc':
        return a.amount - b.amount;
      default:
        return new Date(b.transactionDate) - new Date(a.transactionDate);
    }
  });

  return result;
});

const groupedTransactions = computed(() => {
  const groups = {};
  filteredTransactions.value.forEach(t => {
    const date = t.transactionDate;
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(t);
  });
  return groups;
});

const summaryStats = computed(() => {
  const income = filteredTransactions.value
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const expense = filteredTransactions.value
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  return {
    income,
    expense,
    net: income - expense
  };
});

// Methods
const formatDateHeader = (dateStr) => {
  const date = parseISO(dateStr);
  if (isToday(date)) return 'Today';
  if (isYesterday(date)) return 'Yesterday';
  return format(date, 'EEEE, MMMM d, yyyy');
};

const formatDateTotal = (transactions) => {
  const income = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const expense = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const net = income - expense;
  const prefix = net >= 0 ? '+' : '';
  return `${prefix}${settingsStore.formatCurrency(net)}`;
};

const clearFilters = () => {
  filters.search = '';
  filters.type = '';
  filters.category = '';
  filters.account = '';
  filters.startDate = format(startOfMonth(new Date()), 'yyyy-MM-dd');
  filters.endDate = format(endOfMonth(new Date()), 'yyyy-MM-dd');
};

const resetForm = () => {
  form.type = 'expense';
  form.amount = '';
  form.categoryId = '';
  form.accountId = '';
  form.description = '';
  form.transactionDate = format(new Date(), 'yyyy-MM-dd');
  form.notes = '';

  Object.keys(errors).forEach(key => errors[key] = '');
};

const openAddModal = () => {
  isEditing.value = false;
  selectedTransaction.value = null;
  resetForm();
  isModalOpen.value = true;
};

const openEditModal = (transaction) => {
  isEditing.value = true;
  selectedTransaction.value = transaction;

  form.type = transaction.type;
  form.amount = transaction.amount;
  form.categoryId = transaction.category?.id || '';
  form.accountId = transaction.account?.id || '';
  form.description = transaction.description || '';
  // Convert date to yyyy-MM-dd format for date input
  form.transactionDate = transaction.transactionDate ? format(new Date(transaction.transactionDate), 'yyyy-MM-dd') : '';
  form.notes = transaction.notes || '';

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

  if (!form.transactionDate) {
    errors.transactionDate = 'Please select a date';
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
      category_id: form.categoryId,
      account_id: form.accountId,
      description: form.description,
      transaction_date: form.transactionDate,
      notes: form.notes
    };

    if (isEditing.value) {
      await transactionsStore.updateTransaction(selectedTransaction.value.id, data);
      notificationsStore.success('Transaction updated successfully');
    } else {
      await transactionsStore.createTransaction(data);
      notificationsStore.success('Transaction added successfully');
    }

    closeModal();
    await transactionsStore.fetchTransactions();
    await accountsStore.fetchAccounts();
  } catch (error) {
    notificationsStore.error(error.message || 'Failed to save transaction');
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
    await transactionsStore.deleteTransaction(selectedTransaction.value.id);
    notificationsStore.success('Transaction deleted successfully');
    showDeleteConfirm.value = false;
    closeModal();
    await transactionsStore.fetchTransactions();
    await accountsStore.fetchAccounts();
  } catch (error) {
    notificationsStore.error(error.message || 'Failed to delete transaction');
  } finally {
    deleting.value = false;
  }
};

// Watch form type changes to reset category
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
      transactionsStore.fetchTransactions(),
      categoriesStore.fetchCategories(),
      accountsStore.fetchAccounts()
    ]);

    // Check if we should open add modal (from dashboard)
    if (route.query.action === 'add') {
      openAddModal();
      // Clear query parameter
      router.replace({ query: {} });
    }
  } catch (error) {
    notificationsStore.error('Failed to load data');
  } finally {
    loading.value = false;
  }
});
</script>

<style lang="scss" scoped>
.transactions-view {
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

  &__filters {
    margin-bottom: $spacing-6;
  }

  &__filters-row {
    display: flex;
    flex-wrap: wrap;
    gap: $spacing-3;
    align-items: flex-end;

    > * {
      flex: 1;
      min-width: 150px;
    }

    @media (max-width: 768px) {
      > * {
        min-width: 100%;
      }
    }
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

  &__list-card {
    min-height: 400px;
  }

  &__list-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
  }

  &__count {
    font-size: $font-size-sm;
    color: $gray-500;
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

  &__date-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: $spacing-3 $spacing-4;
    background-color: $gray-50;
    border-radius: $radius-md;
    margin: $spacing-3 0;

    &:first-child {
      margin-top: 0;
    }
  }

  &__date {
    font-size: $font-size-sm;
    font-weight: $font-weight-medium;
    color: $gray-600;
  }

  &__date-total {
    font-family: $font-heading;
    font-size: $font-size-sm;
    font-weight: $font-weight-semibold;
    color: $primary;
  }
}

// Transaction Form
.transaction-form {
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
}
</style>
