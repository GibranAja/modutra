<template>
  <div class="budget-card" :class="statusClass">
    <div class="budget-card__header">
      <div class="budget-card__category">
        <div
          class="budget-card__icon"
          :style="{ backgroundColor: budget.category?.color }"
        >
          <i :class="budget.category?.icon || 'fas fa-tag'"></i>
        </div>
        <div class="budget-card__info">
          <h4 class="budget-card__name">{{ budget.category?.name }}</h4>
          <span class="budget-card__period">{{ periodLabel }}</span>
        </div>
      </div>

      <div class="budget-card__amounts">
        <span class="budget-card__spent">{{ formattedSpent }}</span>
        <span class="budget-card__separator">/</span>
        <span class="budget-card__total">{{ formattedBudget }}</span>
      </div>
    </div>

    <div class="budget-card__progress">
      <div class="budget-card__progress-bar">
        <div
          class="budget-card__progress-fill"
          :style="{ width: `${Math.min(percentage, 100)}%` }"
        ></div>
        <div
          v-if="percentage > 100"
          class="budget-card__progress-overflow"
          :style="{ width: `${Math.min(percentage - 100, 100)}%` }"
        ></div>
      </div>
      <span class="budget-card__percentage">{{ percentage.toFixed(0) }}%</span>
    </div>

    <div class="budget-card__footer">
      <div class="budget-card__remaining">
        <span class="budget-card__remaining-label">
          {{ isOverBudget ? 'Over budget by' : 'Remaining' }}
        </span>
        <span class="budget-card__remaining-value" :class="{ 'budget-card__remaining-value--negative': isOverBudget }">
          {{ formattedRemaining }}
        </span>
      </div>

      <div v-if="budget.spending?.daysRemaining > 0" class="budget-card__daily">
        <span class="budget-card__daily-label">Daily allowance</span>
        <span class="budget-card__daily-value">{{ formattedDailyAllowance }}</span>
      </div>
    </div>

    <div v-if="showActions" class="budget-card__actions">
      <slot name="actions"></slot>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useSettingsStore } from '@/stores/settings';

const props = defineProps({
  budget: {
    type: Object,
    required: true
  },
  showActions: {
    type: Boolean,
    default: false
  }
});

const settingsStore = useSettingsStore();

const percentage = computed(() =>
  props.budget.spending?.percentage || 0
);

const isOverBudget = computed(() => percentage.value >= 100);
const isWarning = computed(() =>
  percentage.value >= props.budget.warningThreshold && !isOverBudget.value
);

const statusClass = computed(() => ({
  'budget-card--over': isOverBudget.value,
  'budget-card--warning': isWarning.value,
  'budget-card--healthy': !isOverBudget.value && !isWarning.value
}));

const formattedSpent = computed(() =>
  settingsStore.formatCurrency(props.budget.spending?.spent || 0)
);

const formattedBudget = computed(() =>
  settingsStore.formatCurrency(props.budget.amount)
);

const formattedRemaining = computed(() =>
  settingsStore.formatCurrency(Math.abs(props.budget.spending?.remaining || 0))
);

const formattedDailyAllowance = computed(() =>
  settingsStore.formatCurrency(props.budget.spending?.dailyAllowance || 0)
);

const periodLabel = computed(() => {
  if (props.budget.periodType === 'monthly') {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[props.budget.budgetMonth - 1]} ${props.budget.budgetYear}`;
  }
  return props.budget.budgetYear?.toString();
});
</script>

<style lang="scss" scoped>
.budget-card {
  background-color: white;
  border: 1px solid $gray-200;
  border-radius: $radius-lg;
  padding: $spacing-5;
  transition: all $transition-base $ease-out;

  &:hover {
    box-shadow: $shadow-md;
  }

  &--healthy {
    .budget-card__progress-fill {
      background-color: $success;
    }
  }

  &--warning {
    border-color: $warning;

    .budget-card__progress-fill {
      background-color: $warning;
    }
  }

  &--over {
    border-color: $danger;

    .budget-card__progress-fill {
      background-color: $danger;
    }
  }

  &__header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: $spacing-4;
    margin-bottom: $spacing-4;
  }

  &__category {
    display: flex;
    align-items: center;
    gap: $spacing-3;
  }

  &__icon {
    width: 40px;
    height: 40px;
    border-radius: $radius-lg;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-size: $font-size-sm;
  }

  &__info {
    min-width: 0;
  }

  &__name {
    font-size: $font-size-base;
    font-weight: $font-weight-semibold;
    color: $gray-800;
    margin: 0;
  }

  &__period {
    font-size: $font-size-xs;
    color: $gray-500;
  }

  &__amounts {
    text-align: right;
  }

  &__spent {
    font-family: $font-heading;
    font-size: $font-size-lg;
    font-weight: $font-weight-bold;
    color: $primary;
  }

  &__separator {
    color: $gray-400;
    margin: 0 $spacing-1;
  }

  &__total {
    font-size: $font-size-sm;
    color: $gray-500;
  }

  &__progress {
    display: flex;
    align-items: center;
    gap: $spacing-3;
    margin-bottom: $spacing-4;
  }

  &__progress-bar {
    flex: 1;
    height: 8px;
    background-color: $gray-100;
    border-radius: $radius-full;
    overflow: hidden;
    position: relative;
  }

  &__progress-fill {
    height: 100%;
    border-radius: $radius-full;
    transition: width $transition-slow $ease-out;
  }

  &__progress-overflow {
    position: absolute;
    right: 0;
    top: 0;
    height: 100%;
    background-color: rgba($danger, 0.3);
    border-radius: $radius-full;
  }

  &__percentage {
    font-size: $font-size-sm;
    font-weight: $font-weight-semibold;
    color: $gray-600;
    min-width: 45px;
    text-align: right;
  }

  &__footer {
    display: flex;
    justify-content: space-between;
    padding-top: $spacing-4;
    border-top: 1px solid $gray-100;
  }

  &__remaining,
  &__daily {
    display: flex;
    flex-direction: column;
    gap: $spacing-1;
  }

  &__remaining-label,
  &__daily-label {
    font-size: $font-size-xs;
    color: $gray-500;
  }

  &__remaining-value,
  &__daily-value {
    font-family: $font-heading;
    font-size: $font-size-base;
    font-weight: $font-weight-semibold;
    color: $success;
  }

  &__remaining-value--negative {
    color: $danger;
  }

  &__daily-value {
    color: $accent;
  }

  &__actions {
    margin-top: $spacing-4;
    padding-top: $spacing-4;
    border-top: 1px solid $gray-100;
    display: flex;
    justify-content: flex-end;
    gap: $spacing-2;
  }
}
</style>
