<template>
  <div class="reports-view">
    <!-- Header -->
    <header class="reports-view__header">
      <div class="reports-view__title-section">
        <h1 class="reports-view__title">Reports</h1>
        <p class="reports-view__subtitle">Analyze your financial data</p>
      </div>
      <div class="reports-view__actions">
        <BaseButton variant="secondary" @click="exportReport" :disabled="loading">
          <i class="fas fa-download"></i>
          Export
        </BaseButton>
      </div>
    </header>

    <!-- Loading State -->
    <div v-if="loading" class="reports-view__loading">
      <i class="fas fa-spinner fa-spin"></i>
      <span>Loading reports data...</span>
    </div>

    <!-- Main Content -->
    <template v-else>
      <!-- Date Range Filter -->
      <BaseCard class="reports-view__filters">
        <div class="reports-view__filters-row">
          <BaseSelect
            v-model="dateRange"
            :options="dateRangeOptions"
            size="small"
          />
          <template v-if="dateRange === 'custom'">
            <DatePicker v-model="customStartDate" size="small" />
            <DatePicker v-model="customEndDate" size="small" />
          </template>
        </div>
      </BaseCard>

      <!-- Summary Stats -->
      <div class="reports-view__summary">
        <StatCard
          label="Total Income"
          :value="reportData.totalIncome"
          icon="fas fa-arrow-down"
          iconColor="#22c55e"
          type="currency"
        />
        <StatCard
          label="Total Expenses"
          :value="reportData.totalExpense"
          icon="fas fa-arrow-up"
          iconColor="#ef4444"
          type="currency"
        />
        <StatCard
          label="Net Savings"
          :value="reportData.netSavings"
          icon="fas fa-piggy-bank"
          iconColor="#d99a48"
          type="currency"
        />
        <StatCard
          label="Savings Rate"
          :value="reportData.savingsRate"
          icon="fas fa-percentage"
          iconColor="#083433"
          type="percentage"
        />
      </div>

      <!-- Charts Grid -->
      <div class="reports-view__charts">
        <!-- Income vs Expenses Trend -->
        <BaseCard class="reports-view__chart-card reports-view__chart-card--wide">
          <template #header>
            <h3 class="reports-view__chart-title">Income vs Expenses Over Time</h3>
          </template>
          <div v-if="hasTrendData" class="reports-view__chart">
            <TrendChart
              :labels="trendLabels"
              :datasets="trendDatasets"
              type="line"
              :aspectRatio="2.5"
            />
          </div>
          <EmptyState
            v-else
            icon="fas fa-chart-line"
            title="No data available"
            description="Add transactions to see trends"
            size="small"
          />
        </BaseCard>

        <!-- Expense by Category -->
        <BaseCard class="reports-view__chart-card">
          <template #header>
            <h3 class="reports-view__chart-title">Expense by Category</h3>
          </template>
          <div v-if="hasExpenseData" class="reports-view__chart">
            <SpendingChart
              :data="expenseByCategory"
              :showLegend="false"
              cutout="65%"
            />
            <div class="reports-view__chart-legend">
              <div
                v-for="item in expenseByCategory"
                :key="item.name"
                class="reports-view__legend-item"
              >
                <span
                  class="reports-view__legend-color"
                  :style="{ backgroundColor: item.color }"
                ></span>
                <span class="reports-view__legend-label">{{ item.name }}</span>
                <span class="reports-view__legend-value">
                  {{ formatCurrency(item.value) }}
                </span>
              </div>
            </div>
          </div>
          <EmptyState
            v-else
            icon="fas fa-chart-pie"
            title="No expense data"
            size="small"
          />
        </BaseCard>

        <!-- Income by Category -->
        <BaseCard class="reports-view__chart-card">
          <template #header>
            <h3 class="reports-view__chart-title">Income by Category</h3>
          </template>
          <div v-if="hasIncomeData" class="reports-view__chart">
            <SpendingChart
              :data="incomeByCategory"
              :showLegend="false"
              cutout="65%"
            />
            <div class="reports-view__chart-legend">
              <div
                v-for="item in incomeByCategory"
                :key="item.name"
                class="reports-view__legend-item"
              >
                <span
                  class="reports-view__legend-color"
                  :style="{ backgroundColor: item.color }"
                ></span>
                <span class="reports-view__legend-label">{{ item.name }}</span>
                <span class="reports-view__legend-value">
                  {{ formatCurrency(item.value) }}
                </span>
              </div>
            </div>
        </div>
        <EmptyState
          v-else
          icon="fas fa-chart-pie"
          title="No income data"
          size="small"
        />
      </BaseCard>
    </div>

    <!-- Top Categories Table -->
    <BaseCard>
      <template #header>
        <div class="reports-view__table-header">
          <h3 class="reports-view__chart-title">Top Spending Categories</h3>
        </div>
      </template>

      <div v-if="topCategories.length" class="reports-view__table">
        <table>
          <thead>
            <tr>
              <th>Category</th>
              <th>Transactions</th>
              <th>Average</th>
              <th>Total</th>
              <th>% of Total</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="category in topCategories" :key="category.id">
              <td>
                <div class="reports-view__category-cell">
                  <div
                    class="reports-view__category-icon"
                    :style="{ backgroundColor: category.color }"
                  >
                    <i :class="category.icon"></i>
                  </div>
                  {{ category.name }}
                </div>
              </td>
              <td>{{ category.count }}</td>
              <td>{{ formatCurrency(category.average) }}</td>
              <td class="reports-view__amount-cell">{{ formatCurrency(category.total) }}</td>
              <td>
                <div class="reports-view__percentage-cell">
                  <div
                    class="reports-view__percentage-bar"
                    :style="{
                      width: `${category.percentage}%`,
                      backgroundColor: category.color
                    }"
                  ></div>
                  <span>{{ category.percentage.toFixed(1) }}%</span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <EmptyState
        v-else
        icon="fas fa-table"
        title="No category data"
        description="Add transactions to see category breakdown"
        size="small"
      />
    </BaseCard>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { format, startOfMonth, endOfMonth, subMonths, startOfYear, endOfYear } from 'date-fns';
import { useTransactionsStore } from '@/stores/transactions';
import { useSettingsStore } from '@/stores/settings';
import { useNotificationsStore } from '@/stores/notifications';

import BaseButton from '@/components/ui/BaseButton.vue';
import BaseCard from '@/components/ui/BaseCard.vue';
import BaseSelect from '@/components/ui/BaseSelect.vue';
import DatePicker from '@/components/ui/DatePicker.vue';
import StatCard from '@/components/ui/StatCard.vue';
import EmptyState from '@/components/ui/EmptyState.vue';
import SpendingChart from '@/components/charts/SpendingChart.vue';
import TrendChart from '@/components/charts/TrendChart.vue';

const transactionsStore = useTransactionsStore();
const settingsStore = useSettingsStore();
const notificationsStore = useNotificationsStore();

// State
const loading = ref(true);
const dateRange = ref('thisMonth');
const customStartDate = ref(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
const customEndDate = ref(format(endOfMonth(new Date()), 'yyyy-MM-dd'));

const dateRangeOptions = [
  { value: 'thisMonth', label: 'This Month' },
  { value: 'lastMonth', label: 'Last Month' },
  { value: 'last3Months', label: 'Last 3 Months' },
  { value: 'last6Months', label: 'Last 6 Months' },
  { value: 'thisYear', label: 'This Year' },
  { value: 'custom', label: 'Custom Range' }
];

// Computed
const dateFilters = computed(() => {
  const now = new Date();

  switch (dateRange.value) {
    case 'thisMonth':
      return {
        start: format(startOfMonth(now), 'yyyy-MM-dd'),
        end: format(endOfMonth(now), 'yyyy-MM-dd')
      };
    case 'lastMonth':
      const lastMonth = subMonths(now, 1);
      return {
        start: format(startOfMonth(lastMonth), 'yyyy-MM-dd'),
        end: format(endOfMonth(lastMonth), 'yyyy-MM-dd')
      };
    case 'last3Months':
      return {
        start: format(startOfMonth(subMonths(now, 2)), 'yyyy-MM-dd'),
        end: format(endOfMonth(now), 'yyyy-MM-dd')
      };
    case 'last6Months':
      return {
        start: format(startOfMonth(subMonths(now, 5)), 'yyyy-MM-dd'),
        end: format(endOfMonth(now), 'yyyy-MM-dd')
      };
    case 'thisYear':
      return {
        start: format(startOfYear(now), 'yyyy-MM-dd'),
        end: format(endOfYear(now), 'yyyy-MM-dd')
      };
    case 'custom':
      return {
        start: customStartDate.value,
        end: customEndDate.value
      };
    default:
      return {
        start: format(startOfMonth(now), 'yyyy-MM-dd'),
        end: format(endOfMonth(now), 'yyyy-MM-dd')
      };
  }
});

const filteredTransactions = computed(() => {
  const { start, end } = dateFilters.value;
  return transactionsStore.transactions.filter(t =>
    t.transactionDate >= start && t.transactionDate <= end
  );
});

const reportData = computed(() => {
  const income = filteredTransactions.value
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const expense = filteredTransactions.value
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const net = income - expense;
  const savingsRate = income > 0 ? ((net / income) * 100) : 0;

  return {
    totalIncome: income,
    totalExpense: expense,
    netSavings: net,
    savingsRate: savingsRate
  };
});

const hasExpenseData = computed(() => expenseByCategory.value.length > 0);
const hasIncomeData = computed(() => incomeByCategory.value.length > 0);
const hasTrendData = computed(() => trendLabels.value.length > 0);

const expenseByCategory = computed(() => {
  const expenses = filteredTransactions.value.filter(t => t.type === 'expense');
  const grouped = {};

  expenses.forEach(t => {
    const key = t.categoryId;
    if (!grouped[key]) {
      grouped[key] = {
        name: t.category?.name || 'Uncategorized',
        color: t.category?.color || '#6b7280',
        value: 0
      };
    }
    grouped[key].value += t.amount;
  });

  return Object.values(grouped).sort((a, b) => b.value - a.value);
});

const incomeByCategory = computed(() => {
  const income = filteredTransactions.value.filter(t => t.type === 'income');
  const grouped = {};

  income.forEach(t => {
    const key = t.categoryId;
    if (!grouped[key]) {
      grouped[key] = {
        name: t.category?.name || 'Uncategorized',
        color: t.category?.color || '#6b7280',
        value: 0
      };
    }
    grouped[key].value += t.amount;
  });

  return Object.values(grouped).sort((a, b) => b.value - a.value);
});

const trendLabels = computed(() => {
  return transactionsStore.monthlyTrend.map(item => item.month);
});

const trendDatasets = computed(() => [
  {
    label: 'Income',
    data: transactionsStore.monthlyTrend.map(item => item.income),
    color: '#22c55e'
  },
  {
    label: 'Expenses',
    data: transactionsStore.monthlyTrend.map(item => item.expense),
    color: '#ef4444'
  }
]);

const topCategories = computed(() => {
  const totalExpense = reportData.value.totalExpense;
  if (totalExpense === 0) return [];

  return expenseByCategory.value.slice(0, 10).map(cat => {
    const transactions = filteredTransactions.value.filter(
      t => t.type === 'expense' && t.category?.name === cat.name
    );

    return {
      ...cat,
      id: cat.name,
      icon: transactions[0]?.category?.icon || 'fas fa-tag',
      count: transactions.length,
      total: cat.value,
      average: cat.value / transactions.length,
      percentage: (cat.value / totalExpense) * 100
    };
  });
});

// Methods
const formatCurrency = (amount) => settingsStore.formatCurrency(amount);

const exportReport = async () => {
  try {
    // In production, this would call an API endpoint
    notificationsStore.info('Export feature coming soon!');
  } catch (error) {
    notificationsStore.error('Failed to export report');
  }
};

// Watch for date changes
watch([dateRange, customStartDate, customEndDate], () => {
  // Could trigger API call for filtered data
});

// Lifecycle
onMounted(async () => {
  loading.value = true;
  try {
    await transactionsStore.fetchTransactions();
  } catch (error) {
    notificationsStore.error(error.message || 'Failed to load reports data');
  } finally {
    loading.value = false;
  }
});
</script>

<style lang="scss" scoped>
.reports-view {
  padding: $spacing-6;
  max-width: 1400px;
  margin: 0 auto;

  &__loading {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: $spacing-3;
    padding: $spacing-12;
    color: $gray-500;
    font-size: $font-size-lg;

    i {
      font-size: $font-size-2xl;
      color: $primary;
    }
  }

  &__header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    margin-bottom: $spacing-6;
    gap: $spacing-4;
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
    gap: $spacing-3;
    align-items: flex-end;
    flex-wrap: wrap;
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

  &__charts {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: $spacing-6;
    margin-bottom: $spacing-6;

    @media (max-width: 1024px) {
      grid-template-columns: 1fr;
    }
  }

  &__chart-card {
    min-height: 400px;

    &--wide {
      grid-column: 1 / -1;
    }
  }

  &__chart-title {
    font-family: $font-heading;
    font-size: $font-size-lg;
    font-weight: $font-weight-semibold;
    color: $primary;
    margin: 0;
  }

  &__chart {
    padding: $spacing-4 0;
  }

  &__chart-legend {
    margin-top: $spacing-4;
    padding-top: $spacing-4;
    border-top: 1px solid $gray-100;
  }

  &__legend-item {
    display: flex;
    align-items: center;
    gap: $spacing-3;
    padding: $spacing-2 0;

    &:not(:last-child) {
      border-bottom: 1px solid $gray-50;
    }
  }

  &__legend-color {
    width: 12px;
    height: 12px;
    border-radius: $radius-full;
    flex-shrink: 0;
  }

  &__legend-label {
    flex: 1;
    font-size: $font-size-sm;
    color: $gray-700;
  }

  &__legend-value {
    font-family: $font-heading;
    font-size: $font-size-sm;
    font-weight: $font-weight-semibold;
    color: $primary;
  }

  &__table-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  &__table {
    overflow-x: auto;

    table {
      width: 100%;
      border-collapse: collapse;
    }

    th, td {
      padding: $spacing-4;
      text-align: left;
      border-bottom: 1px solid $gray-100;
    }

    th {
      font-size: $font-size-xs;
      font-weight: $font-weight-semibold;
      color: $gray-500;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      background-color: $gray-50;
    }

    td {
      font-size: $font-size-sm;
      color: $gray-700;
    }

    tbody tr:hover {
      background-color: $gray-50;
    }
  }

  &__category-cell {
    display: flex;
    align-items: center;
    gap: $spacing-3;
  }

  &__category-icon {
    width: 32px;
    height: 32px;
    border-radius: $radius-md;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-size: $font-size-xs;
    flex-shrink: 0;
  }

  &__amount-cell {
    font-family: $font-heading;
    font-weight: $font-weight-semibold;
    color: $primary;
  }

  &__percentage-cell {
    display: flex;
    align-items: center;
    gap: $spacing-3;
    min-width: 150px;

    span {
      min-width: 50px;
      text-align: right;
    }
  }

  &__percentage-bar {
    height: 8px;
    border-radius: $radius-full;
    flex: 1;
    max-width: 80px;
  }
}
</style>
