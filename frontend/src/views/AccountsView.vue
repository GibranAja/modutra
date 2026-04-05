<template>
  <div class="accounts-view">
    <!-- Header -->
    <header class="accounts-view__header">
      <div class="accounts-view__title-section">
        <h1 class="accounts-view__title">Accounts</h1>
        <p class="accounts-view__subtitle">Manage your financial accounts</p>
      </div>
      <BaseButton @click="openAddModal">
        <i class="fas fa-plus"></i>
        Add Account
      </BaseButton>
    </header>

    <!-- Summary -->
    <div class="accounts-view__summary">
      <BaseCard variant="elevated" class="accounts-view__total-card">
        <div class="accounts-view__total">
          <div class="accounts-view__total-label">Total Balance</div>
          <div class="accounts-view__total-value">
            {{ formatCurrency(totalBalance) }}
          </div>
          <div class="accounts-view__total-breakdown">
            <span class="accounts-view__breakdown-item accounts-view__breakdown-item--positive">
              <i class="fas fa-arrow-up"></i>
              Assets: {{ formatCurrency(totalAssets) }}
            </span>
            <span class="accounts-view__breakdown-item accounts-view__breakdown-item--negative">
              <i class="fas fa-arrow-down"></i>
              Liabilities: {{ formatCurrency(totalLiabilities) }}
            </span>
          </div>
        </div>
      </BaseCard>
    </div>

    <!-- Accounts by Type -->
    <div class="accounts-view__content">
      <div v-if="loading" class="accounts-view__loading">
        <i class="fas fa-spinner fa-spin"></i>
        <span>Loading accounts...</span>
      </div>

      <template v-else-if="accounts.length">
        <div v-for="(group, type) in groupedAccounts" :key="type" class="accounts-view__group">
          <h2 class="accounts-view__group-title">
            <i :class="getAccountIcon(type)"></i>
            {{ formatAccountType(type) }}
            <span class="accounts-view__group-total">
              {{ formatCurrency(getGroupTotal(group)) }}
            </span>
          </h2>

          <div class="accounts-view__grid">
            <div
              v-for="account in group"
              :key="account.id"
              class="account-card"
              :class="{ 'account-card--inactive': !account.isActive }"
              @click="openEditModal(account)"
            >
              <div class="account-card__header">
                <div
                  class="account-card__icon"
                  :style="{ backgroundColor: getAccountColor(account.type) }"
                >
                  <i :class="getAccountIcon(account.type)"></i>
                </div>
                <div class="account-card__info">
                  <h3 class="account-card__name">{{ account.name }}</h3>
                  <span class="account-card__type">{{ formatAccountType(account.type) }}</span>
                </div>
                <span v-if="!account.isActive" class="account-card__badge">
                  Inactive
                </span>
              </div>

              <div class="account-card__balance">
                <span class="account-card__balance-label">Current Balance</span>
                <span
                  class="account-card__balance-value"
                  :class="{ 'account-card__balance-value--negative': account.currentBalance < 0 }"
                >
                  {{ formatCurrency(account.currentBalance) }}
                </span>
              </div>

              <div v-if="account.description" class="account-card__description">
                {{ account.description }}
              </div>
            </div>
          </div>
        </div>
      </template>

      <EmptyState
        v-else
        icon="fas fa-university"
        title="No accounts yet"
        description="Add your bank accounts, credit cards, and other financial accounts"
        size="large"
      >
        <BaseButton @click="openAddModal">
          <i class="fas fa-plus"></i>
          Add Account
        </BaseButton>
      </EmptyState>
    </div>

    <!-- Add/Edit Account Modal -->
    <BaseModal
      v-model="isModalOpen"
      :title="isEditing ? 'Edit Account' : 'Add Account'"
      size="medium"
    >
      <form @submit.prevent="handleSubmit" class="account-form">
        <BaseInput
          v-model="form.name"
          label="Account Name"
          placeholder="e.g., Main Checking, Credit Card"
          :error="errors.name"
          required
        />

        <BaseSelect
          v-model="form.type"
          label="Account Type"
          :options="typeOptions"
          :error="errors.type"
          required
        />

        <BaseInput
          v-model="form.balance"
          :label="isEditing ? 'Current Balance' : 'Initial Balance'"
          type="number"
          placeholder="0.00"
          prefixIcon="fas fa-money-bill"
          :error="errors.balance"
          required
        />

        <BaseInput
          v-model="form.description"
          label="Description"
          placeholder="Optional description or notes"
        />

        <div class="account-form__checkbox">
          <label class="account-form__checkbox-label">
            <input
              type="checkbox"
              v-model="form.isActive"
            />
            <span class="account-form__checkbox-text">
              Active account
              <small>Inactive accounts won't appear in transaction forms</small>
            </span>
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
          {{ isEditing ? 'Update' : 'Add' }} Account
        </BaseButton>
      </template>
    </BaseModal>

    <!-- Delete Confirmation -->
    <ConfirmDialog
      v-model="showDeleteConfirm"
      title="Delete Account"
      message="Are you sure you want to delete this account? All transactions associated with this account will also be deleted."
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
import { useAccountsStore } from '@/stores/accounts';
import { useSettingsStore } from '@/stores/settings';
import { useNotificationsStore } from '@/stores/notifications';

import BaseButton from '@/components/ui/BaseButton.vue';
import BaseCard from '@/components/ui/BaseCard.vue';
import BaseInput from '@/components/ui/BaseInput.vue';
import BaseSelect from '@/components/ui/BaseSelect.vue';
import BaseModal from '@/components/ui/BaseModal.vue';
import EmptyState from '@/components/ui/EmptyState.vue';
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue';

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
const selectedAccount = ref(null);

const form = reactive({
  name: '',
  type: 'bank',
  balance: '',
  description: '',
  isActive: true
});

const errors = reactive({
  name: '',
  type: '',
  balance: ''
});

// Options
const typeOptions = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank', label: 'Bank Account' },
  { value: 'credit_card', label: 'Credit Card' },
  { value: 'e_wallet', label: 'E-Wallet' },
  { value: 'investment', label: 'Investment' },
  { value: 'savings', label: 'Savings' }
];

// Computed
const accounts = computed(() => accountsStore.accounts);

const groupedAccounts = computed(() => {
  const groups = {};
  const order = ['bank', 'cash', 'e_wallet', 'savings', 'investment', 'credit_card'];

  order.forEach(type => {
    const typeAccounts = accounts.value.filter(a => a.type === type);
    if (typeAccounts.length > 0) {
      groups[type] = typeAccounts;
    }
  });

  return groups;
});

const totalAssets = computed(() =>
  accounts.value
    .filter(a => a.type !== 'credit_card' && a.currentBalance > 0)
    .reduce((sum, a) => sum + a.currentBalance, 0)
);

const totalLiabilities = computed(() =>
  accounts.value
    .filter(a => a.type === 'credit_card' || a.currentBalance < 0)
    .reduce((sum, a) => sum + Math.abs(a.currentBalance), 0)
);

const totalBalance = computed(() => totalAssets.value - totalLiabilities.value);

const hasChanges = computed(() => {
  if (!isEditing.value || !selectedAccount.value) return true;

  return (
    form.name !== selectedAccount.value.name ||
    form.type !== selectedAccount.value.type ||
    form.description !== (selectedAccount.value.description || '') ||
    parseFloat(form.balance) !== selectedAccount.value.currentBalance ||
    form.isActive !== selectedAccount.value.isActive
  );
});

// Methods
const formatCurrency = (amount) => settingsStore.formatCurrency(amount);

const getAccountIcon = (type) => {
  const icons = {
    cash: 'fas fa-wallet',
    bank: 'fas fa-university',
    credit_card: 'fas fa-credit-card',
    e_wallet: 'fas fa-mobile-alt',
    investment: 'fas fa-chart-line',
    savings: 'fas fa-piggy-bank'
  };
  return icons[type] || 'fas fa-wallet';
};

const getAccountColor = (type) => {
  const colors = {
    cash: '#22c55e',
    bank: '#3b82f6',
    credit_card: '#ef4444',
    e_wallet: '#8b5cf6',
    investment: '#f59e0b',
    savings: '#06b6d4'
  };
  return colors[type] || '#6b7280';
};

const formatAccountType = (type) => {
  const types = {
    cash: 'Cash',
    bank: 'Bank Accounts',
    credit_card: 'Credit Cards',
    e_wallet: 'E-Wallets',
    investment: 'Investments',
    savings: 'Savings'
  };
  return types[type] || type;
};

const getGroupTotal = (accounts) =>
  accounts.reduce((sum, a) => sum + a.currentBalance, 0);

const resetForm = () => {
  form.name = '';
  form.type = 'bank';
  form.balance = '';
  form.description = '';
  form.isActive = true;
  Object.keys(errors).forEach(key => errors[key] = '');
};

const openAddModal = () => {
  isEditing.value = false;
  selectedAccount.value = null;
  resetForm();
  isModalOpen.value = true;
};

const openEditModal = (account) => {
  isEditing.value = true;
  selectedAccount.value = account;

  form.name = account.name;
  form.type = account.type;
  form.balance = account.currentBalance;
  form.description = account.description || '';
  form.isActive = account.isActive;

  isModalOpen.value = true;
};

const closeModal = () => {
  isModalOpen.value = false;
  resetForm();
};

const validateForm = () => {
  let valid = true;
  Object.keys(errors).forEach(key => errors[key] = '');

  if (!form.name.trim()) {
    errors.name = 'Account name is required';
    valid = false;
  }

  if (!form.type) {
    errors.type = 'Please select an account type';
    valid = false;
  }

  if (form.balance === '' || form.balance === null) {
    errors.balance = 'Please enter a balance';
    valid = false;
  }

  return valid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  saving.value = true;

  try {
    if (isEditing.value) {
      // Update account with current_balance
      const data = {
        name: form.name.trim(),
        type: form.type,
        description: form.description.trim(),
        is_active: form.isActive,
        current_balance: parseFloat(form.balance)
      };
      await accountsStore.updateAccount(selectedAccount.value.id, data);
      notificationsStore.success('Account updated successfully');
    } else {
      // Create new account with initial_balance
      const data = {
        name: form.name.trim(),
        type: form.type,
        initial_balance: parseFloat(form.balance),
        description: form.description.trim(),
        is_active: form.isActive
      };
      await accountsStore.createAccount(data);
      notificationsStore.success('Account added successfully');
    }

    closeModal();
    await accountsStore.fetchAccounts();
  } catch (error) {
    notificationsStore.error(error.message || 'Failed to save account');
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
    await accountsStore.deleteAccount(selectedAccount.value.id);
    notificationsStore.success('Account deleted successfully');
    showDeleteConfirm.value = false;
    closeModal();
    await accountsStore.fetchAccounts();
  } catch (error) {
    notificationsStore.error(error.message || 'Failed to delete account');
  } finally {
    deleting.value = false;
  }
};

// Lifecycle

// Lifecycle
onMounted(async () => {
  try {
    await accountsStore.fetchAccounts();
  } catch (error) {
    notificationsStore.error('Failed to load accounts');
  } finally {
    loading.value = false;
  }
});
</script>

<style lang="scss" scoped>
.accounts-view {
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
    margin-bottom: $spacing-6;
  }

  &__total-card {
    background: linear-gradient(135deg, $primary 0%, lighten($primary, 10%) 100%);
  }

  &__total {
    text-align: center;
    padding: $spacing-4;
  }

  &__total-label {
    font-size: $font-size-sm;
    color: rgba(white, 0.8);
    margin-bottom: $spacing-2;
  }

  &__total-value {
    font-family: $font-heading;
    font-size: $font-size-3xl;
    font-weight: $font-weight-bold;
    color: white;
    margin-bottom: $spacing-4;
  }

  &__total-breakdown {
    display: flex;
    justify-content: center;
    gap: $spacing-6;
  }

  &__breakdown-item {
    display: flex;
    align-items: center;
    gap: $spacing-2;
    font-size: $font-size-sm;
    color: rgba(white, 0.9);

    i {
      font-size: $font-size-xs;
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

  &__group {
    margin-bottom: $spacing-8;
  }

  &__group-title {
    display: flex;
    align-items: center;
    gap: $spacing-3;
    font-family: $font-heading;
    font-size: $font-size-lg;
    font-weight: $font-weight-semibold;
    color: $gray-700;
    margin: 0 0 $spacing-4;
    padding-bottom: $spacing-3;
    border-bottom: 1px solid $gray-200;

    i {
      color: $gray-500;
    }
  }

  &__group-total {
    margin-left: auto;
    font-family: $font-heading;
    font-size: $font-size-base;
    color: $primary;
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

// Account Card
.account-card {
  background-color: white;
  border: 1px solid $gray-200;
  border-radius: $radius-lg;
  padding: $spacing-5;
  cursor: pointer;
  transition: all $transition-base;

  &:hover {
    border-color: $gray-300;
    box-shadow: $shadow-md;
    transform: translateY(-2px);
  }

  &--inactive {
    opacity: 0.7;
    background-color: $gray-50;
  }

  &__header {
    display: flex;
    align-items: flex-start;
    gap: $spacing-3;
    margin-bottom: $spacing-4;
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
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &__type {
    font-size: $font-size-xs;
    color: $gray-500;
  }

  &__badge {
    padding: $spacing-1 $spacing-2;
    background-color: $gray-200;
    border-radius: $radius-full;
    font-size: $font-size-xs;
    color: $gray-600;
  }

  &__balance {
    padding: $spacing-4;
    background-color: $gray-50;
    border-radius: $radius-md;
    text-align: center;
    margin-bottom: $spacing-3;
  }

  &__balance-label {
    display: block;
    font-size: $font-size-xs;
    color: $gray-500;
    margin-bottom: $spacing-1;
  }

  &__balance-value {
    font-family: $font-heading;
    font-size: $font-size-xl;
    font-weight: $font-weight-bold;
    color: $primary;

    &--negative {
      color: $danger;
    }
  }

  &__description {
    font-size: $font-size-sm;
    color: $gray-500;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

// Account Form
.account-form {
  display: flex;
  flex-direction: column;
  gap: $spacing-4;

  &__checkbox {
    padding-top: $spacing-2;
  }

  &__checkbox-label {
    display: flex;
    align-items: flex-start;
    gap: $spacing-3;
    cursor: pointer;

    input[type="checkbox"] {
      width: 18px;
      height: 18px;
      margin-top: 2px;
      accent-color: $primary;
    }
  }

  &__checkbox-text {
    font-size: $font-size-sm;
    color: $gray-700;

    small {
      display: block;
      color: $gray-500;
      margin-top: $spacing-1;
    }
  }
}
</style>
