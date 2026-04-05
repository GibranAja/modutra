<template>
  <div class="transaction-item" @click="$emit('click', transaction)">
    <div
      class="transaction-item__icon"
      :style="{ backgroundColor: categoryColor }"
    >
      <i :class="categoryIcon"></i>
    </div>

    <div class="transaction-item__info">
      <h4 class="transaction-item__title">
        {{ transaction.description || transaction.category?.name || 'Transaction' }}
      </h4>
      <div class="transaction-item__meta">
        <span class="transaction-item__category">
          <i :class="transaction.category?.icon || 'fas fa-tag'"></i>
          {{ transaction.category?.name || 'Uncategorized' }}
        </span>
        <span class="transaction-item__separator">•</span>
        <span class="transaction-item__account">
          {{ transaction.account?.name }}
        </span>
      </div>
    </div>

    <div class="transaction-item__amount" :class="amountClass">
      <span class="transaction-item__sign">{{ amountSign }}</span>
      <span class="transaction-item__value">{{ formattedAmount }}</span>
    </div>

    <div class="transaction-item__date">
      <span class="transaction-item__day">{{ dayOfMonth }}</span>
      <span class="transaction-item__month">{{ monthAbbr }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useSettingsStore } from '@/stores/settings';
import { format, parseISO } from 'date-fns';

const props = defineProps({
  transaction: {
    type: Object,
    required: true
  }
});

defineEmits(['click']);

const settingsStore = useSettingsStore();

const categoryIcon = computed(() =>
  props.transaction.category?.icon || 'fas fa-exchange-alt'
);

const categoryColor = computed(() => {
  if (props.transaction.type === 'income') return 'rgba(34, 160, 107, 0.15)';
  if (props.transaction.type === 'expense') return 'rgba(222, 53, 11, 0.15)';
  return 'rgba(0, 101, 255, 0.15)';
});

const amountClass = computed(() => ({
  'transaction-item__amount--income': props.transaction.type === 'income',
  'transaction-item__amount--expense': props.transaction.type === 'expense',
  'transaction-item__amount--transfer': props.transaction.type === 'transfer'
}));

const amountSign = computed(() => {
  if (props.transaction.type === 'income') return '+';
  if (props.transaction.type === 'expense') return '-';
  return '';
});

const formattedAmount = computed(() =>
  settingsStore.formatCurrency(props.transaction.amount)
);

const date = computed(() => {
  const dateStr = props.transaction.transactionDate;
  return typeof dateStr === 'string' ? parseISO(dateStr) : new Date(dateStr);
});

const dayOfMonth = computed(() => format(date.value, 'd'));
const monthAbbr = computed(() => format(date.value, 'MMM'));
</script>

<style lang="scss" scoped>
.transaction-item {
  display: flex;
  align-items: center;
  gap: $spacing-4;
  padding: $spacing-4;
  background-color: white;
  border-radius: $radius-lg;
  cursor: pointer;
  transition: all $transition-fast $ease-out;

  &:hover {
    background-color: $gray-50;
    transform: translateX(4px);
  }

  &__icon {
    width: 44px;
    height: 44px;
    border-radius: $radius-lg;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: $font-size-base;
    color: $primary;
    flex-shrink: 0;
  }

  &__info {
    flex: 1;
    min-width: 0;
  }

  &__title {
    font-size: $font-size-sm;
    font-weight: $font-weight-medium;
    color: $gray-800;
    margin: 0 0 $spacing-1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &__meta {
    display: flex;
    align-items: center;
    gap: $spacing-2;
    font-size: $font-size-xs;
    color: $gray-500;
  }

  &__category,
  &__account {
    display: inline-flex;
    align-items: center;
    gap: $spacing-1;

    i {
      font-size: 10px;
    }
  }

  &__separator {
    color: $gray-300;
  }

  &__amount {
    text-align: right;
    font-family: $font-heading;
    font-size: $font-size-base;
    font-weight: $font-weight-semibold;
    flex-shrink: 0;

    &--income {
      color: $success;
    }

    &--expense {
      color: $danger;
    }

    &--transfer {
      color: $info;
    }
  }

  &__sign {
    margin-right: 2px;
  }

  &__date {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 44px;
    flex-shrink: 0;
    background-color: $gray-50;
    padding: $spacing-2;
    border-radius: $radius-md;
  }

  &__day {
    font-family: $font-heading;
    font-size: $font-size-lg;
    font-weight: $font-weight-bold;
    color: $primary;
    line-height: 1;
  }

  &__month {
    font-size: $font-size-xs;
    color: $gray-500;
    text-transform: uppercase;
    margin-top: 2px;
  }
}
</style>
