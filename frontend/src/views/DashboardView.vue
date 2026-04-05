<template>
  <div class="dashboard-view">
    <!-- Header Section -->
    <header class="dashboard-view__header">
      <div class="dashboard-view__greeting">
        <h1 class="dashboard-view__title">{{ greeting }}, {{ userName }}!</h1>
        <p class="dashboard-view__subtitle">Here's your financial overview for {{ currentMonthYear }}</p>
      </div>
      <div class="dashboard-view__actions">
        <BaseButton @click="goToAddTransaction">
          <i class="fas fa-plus"></i>
          Add Transaction
        </BaseButton>
      </div>
    </header>

    <!-- Quick Stats -->
    <section class="dashboard-view__stats">
      <StatCard
        label="Total Balance"
        :value="totalBalance"
        icon="fas fa-wallet"
        iconColor="#083433"
      />
      <StatCard
        label="Income This Month"
        :value="monthlyIncome"
        icon="fas fa-arrow-down"
        iconColor="#22c55e"
        :trend="incomeTrend"
      />
      <StatCard
        label="Expenses This Month"
        :value="monthlyExpense"
        icon="fas fa-arrow-up"
        iconColor="#ef4444"
        :trend="expenseTrend"
      />
      <StatCard
        label="Net Savings"
        :value="netSavings"
        icon="fas fa-piggy-bank"
        iconColor="#d99a48"
      />
    </section>

    <!-- Main Content Grid -->
    <div class="dashboard-view__grid">
      <!-- Left Column -->
      <div class="dashboard-view__main">
        <!-- Spending Overview Chart -->
        <BaseCard class="dashboard-view__chart-card">
          <template #header>
            <div class="dashboard-view__card-header">
              <h3>Spending by Category</h3>
              <BaseSelect
                v-model="selectedPeriod"
                :options="periodOptions"
                size="small"
              />
            </div>
          </template>

          <div v-if="hasSpendingData" class="dashboard-view__chart">
            <SpendingChart
              :data="spendingChartData"
              :showLegend="true"
              legendPosition="right"
            />
          </div>
          <EmptyState
            v-else
            icon="fas fa-chart-pie"
            title="No spending data"
            description="Start adding transactions to see your spending breakdown"
            size="small"
          />
        </BaseCard>

        <!-- Trend Chart -->
        <BaseCard class="dashboard-view__chart-card">
          <template #header>
            <div class="dashboard-view__card-header">
              <h3>Income vs Expenses</h3>
            </div>
          </template>

          <div v-if="hasTrendData" class="dashboard-view__chart">
            <TrendChart
              :labels="trendLabels"
              :datasets="trendDatasets"
              type="bar"
              :stacked="false"
              :aspectRatio="2.5"
            />
          </div>
          <EmptyState
            v-else
            icon="fas fa-chart-bar"
            title="No trend data"
            description="Add more transactions to see your financial trends"
            size="small"
          />
        </BaseCard>
      </div>

      <!-- Right Column -->
      <div class="dashboard-view__sidebar">
        <!-- Budget Progress -->
        <BaseCard>
          <template #header>
            <div class="dashboard-view__card-header">
              <h3>Budget Progress</h3>
              <router-link to="/budgets" class="dashboard-view__link">
                View All <i class="fas fa-arrow-right"></i>
              </router-link>
            </div>
          </template>

          <div v-if="activeBudgets.length" class="dashboard-view__budgets">
            <BudgetCard
              v-for="budget in activeBudgets.slice(0, 3)"
              :key="budget.id"
              :budget="budget"
            />
          </div>
          <EmptyState
            v-else
            icon="fas fa-bullseye"
            title="No budgets set"
            description="Create budgets to track your spending"
            size="small"
          >
            <BaseButton size="small" @click="goToBudgets">
              Create Budget
            </BaseButton>
          </EmptyState>
        </BaseCard>

        <!-- Recent Transactions -->
        <BaseCard>
          <template #header>
            <div class="dashboard-view__card-header">
              <h3>Recent Transactions</h3>
              <router-link to="/transactions" class="dashboard-view__link">
                View All <i class="fas fa-arrow-right"></i>
              </router-link>
            </div>
          </template>

          <div v-if="recentTransactions.length" class="dashboard-view__transactions">
            <TransactionItem
              v-for="transaction in recentTransactions"
              :key="transaction.id"
              :transaction="transaction"
              @click="goToTransaction(transaction.id)"
            />
          </div>
          <EmptyState
            v-else
            icon="fas fa-receipt"
            title="No transactions"
            description="Start tracking your spending"
            size="small"
          >
            <BaseButton size="small" @click="goToAddTransaction">
              Add Transaction
            </BaseButton>
          </EmptyState>
        </BaseCard>

        <!-- Accounts Overview -->
        <BaseCard>
          <template #header>
            <div class="dashboard-view__card-header">
              <h3>Accounts</h3>
              <router-link to="/accounts" class="dashboard-view__link">
                View All <i class="fas fa-arrow-right"></i>
              </router-link>
            </div>
          </template>

          <div v-if="accounts.length" class="dashboard-view__accounts">
            <div
              v-for="account in accounts.slice(0, 4)"
              :key="account.id"
              class="dashboard-view__account"
            >
              <div
                class="dashboard-view__account-icon"
                :style="{ backgroundColor: getAccountColor(account.type) }"
              >
                <i :class="getAccountIcon(account.type)"></i>
              </div>
              <div class="dashboard-view__account-info">
                <span class="dashboard-view__account-name">{{ account.name }}</span>
                <span class="dashboard-view__account-type">{{ formatAccountType(account.type) }}</span>
              </div>
              <span class="dashboard-view__account-balance">
                {{ formatCurrency(account.currentBalance) }}
              </span>
            </div>
          </div>
          <EmptyState
            v-else
            icon="fas fa-university"
            title="No accounts"
            description="Add your accounts to track balances"
            size="small"
          >
            <BaseButton size="small" @click="goToAccounts">
              Add Account
            </BaseButton>
          </EmptyState>
        </BaseCard>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { format } from 'date-fns';
import { useTransactionsStore } from '@/stores/transactions';
import { useBudgetsStore } from '@/stores/budgets';
import { useAccountsStore } from '@/stores/accounts';
import { useCategoriesStore } from '@/stores/categories';
import { useSettingsStore } from '@/stores/settings';

import BaseButton from '@/components/ui/BaseButton.vue';
import BaseCard from '@/components/ui/BaseCard.vue';
import BaseSelect from '@/components/ui/BaseSelect.vue';
import StatCard from '@/components/ui/StatCard.vue';
import EmptyState from '@/components/ui/EmptyState.vue';
import TransactionItem from '@/components/transactions/TransactionItem.vue';
import BudgetCard from '@/components/budgets/BudgetCard.vue';
import SpendingChart from '@/components/charts/SpendingChart.vue';
import TrendChart from '@/components/charts/TrendChart.vue';

const router = useRouter();
const transactionsStore = useTransactionsStore();
const budgetsStore = useBudgetsStore();
const accountsStore = useAccountsStore();
const categoriesStore = useCategoriesStore();
const settingsStore = useSettingsStore();

// Data
const selectedPeriod = ref('month');
const periodOptions = [
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'year', label: 'This Year' }
];

// Computed
const userName = computed(() => settingsStore.settings.userName || 'User');

const greeting = computed(() => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
});

const currentMonthYear = computed(() => format(new Date(), 'MMMM yyyy'));

const totalBalance = computed(() =>
  accountsStore.accounts.reduce((sum, acc) => sum + (acc.currentBalance || 0), 0)
);

const monthlyIncome = computed(() => transactionsStore.monthlyIncome || 0);
const monthlyExpense = computed(() => transactionsStore.monthlyExpense || 0);
const netSavings = computed(() => monthlyIncome.value - monthlyExpense.value);

const incomeTrend = computed(() => transactionsStore.incomeTrend || 0);
const expenseTrend = computed(() => transactionsStore.expenseTrend || 0);

const recentTransactions = computed(() =>
  (transactionsStore.transactions || []).slice(0, 5)
);

const activeBudgets = computed(() =>
  budgetsStore.currentMonthBudgets || []
);

const accounts = computed(() =>
  accountsStore.activeAccounts || []
);

const hasSpendingData = computed(() =>
  (transactionsStore.spendingByCategory || []).length > 0
);

const spendingChartData = computed(() =>
  (transactionsStore.spendingByCategory || []).map(item => ({
    name: item.categoryName,
    value: item.total,
    color: item.categoryColor
  }))
);

const hasTrendData = computed(() =>
  (transactionsStore.monthlyTrend || []).length > 0
);

const trendLabels = computed(() =>
  (transactionsStore.monthlyTrend || []).map(item => item.month)
);

const trendDatasets = computed(() => [
  {
    label: 'Income',
    data: (transactionsStore.monthlyTrend || []).map(item => item.income),
    color: '#22c55e'
  },
  {
    label: 'Expenses',
    data: (transactionsStore.monthlyTrend || []).map(item => item.expense),
    color: '#ef4444'
  }
]);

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
    bank: 'Bank',
    credit_card: 'Credit Card',
    e_wallet: 'E-Wallet',
    investment: 'Investment',
    savings: 'Savings'
  };
  return types[type] || type;
};

// Navigation
const goToAddTransaction = () => router.push({ path: '/transactions', query: { action: 'add' } });
const goToTransaction = (id) => router.push(`/transactions/${id}`);
const goToBudgets = () => router.push('/budgets');
const goToAccounts = () => router.push('/accounts');

// Lifecycle
onMounted(async () => {
  await Promise.all([
    transactionsStore.fetchTransactions(),
    budgetsStore.fetchBudgets(),
    accountsStore.fetchAccounts(),
    categoriesStore.fetchCategories()
  ]);
});
</script>

<style lang="scss" scoped>
.dashboard-view {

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

  &__greeting {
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

  &__stats {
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
    grid-template-columns: 1fr minmax(300px, 380px);
    gap: $spacing-6;

    @media (max-width: 1024px) {
      grid-template-columns: 1fr;
    }
  }

  &__main {
    display: flex;
    flex-direction: column;
    gap: $spacing-6;
  }

  &__sidebar {
    display: flex;
    flex-direction: column;
    gap: $spacing-6;
  }

  &__chart-card {
    min-height: 350px;
  }

  &__chart {
    padding: $spacing-4 0;
  }

  &__card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;

    h3 {
      font-family: $font-heading;
      font-size: $font-size-lg;
      font-weight: $font-weight-semibold;
      color: $primary;
      margin: 0;
    }
  }

  &__link {
    font-size: $font-size-sm;
    color: $accent;
    text-decoration: none;
    display: flex;
    align-items: center;
    gap: $spacing-1;
    transition: color $transition-fast;

    &:hover {
      color: darken($accent, 10%);
    }

    i {
      font-size: $font-size-xs;
    }
  }

  &__budgets {
    display: flex;
    flex-direction: column;
    gap: $spacing-4;
  }

  &__transactions {
    display: flex;
    flex-direction: column;
  }

  &__accounts {
    display: flex;
    flex-direction: column;
    gap: $spacing-3;
  }

  &__account {
    display: flex;
    align-items: center;
    gap: $spacing-3;
    padding: $spacing-3;
    border-radius: $radius-lg;
    transition: background-color $transition-fast;

    &:hover {
      background-color: $gray-50;
    }
  }

  &__account-icon {
    width: 40px;
    height: 40px;
    border-radius: $radius-md;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-size: $font-size-sm;
    flex-shrink: 0;
  }

  &__account-info {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: $spacing-1;
    min-width: 0;
  }

  &__account-name {
    font-size: $font-size-sm;
    font-weight: $font-weight-medium;
    color: $gray-700;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &__account-type {
    font-size: $font-size-xs;
    color: $gray-500;
  }

  &__account-balance {
    font-family: $font-heading;
    font-size: $font-size-sm;
    font-weight: $font-weight-semibold;
    color: $primary;
  }
}
</style>
