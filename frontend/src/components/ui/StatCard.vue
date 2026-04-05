<template>
  <div class="stat-card" :class="{ 'stat-card--clickable': clickable }">
    <div class="stat-card__icon" :style="{ backgroundColor: iconBg }">
      <i :class="icon"></i>
    </div>
    <div class="stat-card__content">
      <span class="stat-card__label">{{ label }}</span>
      <div class="stat-card__value-row">
        <span class="stat-card__value" :class="valueClass">
          {{ formattedValue }}
        </span>
        <span
          v-if="trend !== null"
          class="stat-card__trend"
          :class="trendClass"
        >
          <i :class="trendIcon"></i>
          {{ Math.abs(trend) }}%
        </span>
      </div>
      <span v-if="subtext" class="stat-card__subtext">{{ subtext }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useSettingsStore } from '@/stores/settings';

const props = defineProps({
  label: {
    type: String,
    required: true
  },
  value: {
    type: Number,
    default: 0
  },
  icon: {
    type: String,
    default: 'fas fa-chart-line'
  },
  iconBg: {
    type: String,
    default: 'rgba(8, 52, 51, 0.1)'
  },
  trend: {
    type: Number,
    default: null
  },
  subtext: {
    type: String,
    default: ''
  },
  type: {
    type: String,
    default: 'currency',
    validator: (v) => ['currency', 'number', 'percentage'].includes(v)
  },
  valueColor: {
    type: String,
    default: 'default',
    validator: (v) => ['default', 'income', 'expense', 'accent'].includes(v)
  },
  clickable: {
    type: Boolean,
    default: false
  }
});

const settingsStore = useSettingsStore();

const formattedValue = computed(() => {
  const val = props.value || 0;
  switch (props.type) {
    case 'currency':
      return settingsStore.formatCurrency(val);
    case 'percentage':
      return `${val.toFixed(1)}%`;
    default:
      return val.toLocaleString();
  }
});

const valueClass = computed(() => ({
  'stat-card__value--income': props.valueColor === 'income',
  'stat-card__value--expense': props.valueColor === 'expense',
  'stat-card__value--accent': props.valueColor === 'accent'
}));

const trendClass = computed(() => ({
  'stat-card__trend--positive': props.trend > 0,
  'stat-card__trend--negative': props.trend < 0
}));

const trendIcon = computed(() =>
  props.trend > 0 ? 'fas fa-arrow-up' : 'fas fa-arrow-down'
);
</script>

<style lang="scss" scoped>
.stat-card {
  display: flex;
  align-items: flex-start;
  gap: $spacing-4;
  padding: $spacing-5;
  background-color: white;
  border: 1px solid $gray-200;
  border-radius: $radius-lg;
  transition: all $transition-base $ease-out;

  &--clickable {
    cursor: pointer;

    &:hover {
      border-color: $primary;
      box-shadow: $shadow-md;
      transform: translateY(-2px);
    }
  }

  &__icon {
    width: 48px;
    height: 48px;
    border-radius: $radius-lg;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: $font-size-lg;
    color: $primary;
    flex-shrink: 0;
  }

  &__content {
    flex: 1;
    min-width: 0;
  }

  &__label {
    display: block;
    font-size: $font-size-sm;
    color: $gray-500;
    margin-bottom: $spacing-1;
  }

  &__value-row {
    display: flex;
    align-items: baseline;
    gap: $spacing-3;
  }

  &__value {
    font-family: $font-heading;
    font-size: $font-size-2xl;
    font-weight: $font-weight-bold;
    color: $primary;
    line-height: 1.2;

    &--income {
      color: $success;
    }

    &--expense {
      color: $danger;
    }

    &--accent {
      color: $accent;
    }
  }

  &__trend {
    display: inline-flex;
    align-items: center;
    gap: $spacing-1;
    font-size: $font-size-xs;
    font-weight: $font-weight-medium;
    padding: $spacing-1 $spacing-2;
    border-radius: $radius-sm;

    &--positive {
      color: $success;
      background-color: $success-light;
    }

    &--negative {
      color: $danger;
      background-color: $danger-light;
    }

    i {
      font-size: 10px;
    }
  }

  &__subtext {
    display: block;
    font-size: $font-size-xs;
    color: $gray-400;
    margin-top: $spacing-1;
  }
}
</style>
