<template>
  <div class="card" :class="cardClasses">
    <div v-if="$slots.header || title" class="card__header">
      <slot name="header">
        <div class="card__header-content">
          <div class="card__title-wrapper">
            <i v-if="icon" :class="icon" class="card__icon"></i>
            <h3 class="card__title">{{ title }}</h3>
          </div>
          <p v-if="subtitle" class="card__subtitle">{{ subtitle }}</p>
        </div>
      </slot>
      <div v-if="$slots.actions" class="card__actions">
        <slot name="actions"></slot>
      </div>
    </div>

    <div class="card__body" :class="{ 'card__body--no-padding': noPadding }">
      <slot></slot>
    </div>

    <div v-if="$slots.footer" class="card__footer">
      <slot name="footer"></slot>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  title: {
    type: String,
    default: ''
  },
  subtitle: {
    type: String,
    default: ''
  },
  icon: {
    type: String,
    default: ''
  },
  variant: {
    type: String,
    default: 'default',
    validator: (v) => ['default', 'elevated', 'outlined', 'flat'].includes(v)
  },
  noPadding: {
    type: Boolean,
    default: false
  },
  hoverable: {
    type: Boolean,
    default: false
  }
});

const cardClasses = computed(() => [
  `card--${props.variant}`,
  {
    'card--hoverable': props.hoverable
  }
]);
</script>

<style lang="scss" scoped>
.card {
  background-color: $card-bg;
  border-radius: $card-radius;
  overflow: hidden;

  // Variants
  &--default {
    border: 1px solid $card-border;
  }

  &--elevated {
    box-shadow: $shadow-md;
  }

  &--outlined {
    border: 2px solid $gray-200;
  }

  &--flat {
    background-color: $gray-50;
  }

  &--hoverable {
    cursor: pointer;
    transition: all $transition-base $ease-out;

    &:hover {
      transform: translateY(-2px);
      box-shadow: $shadow-lg;
    }
  }

  &__header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: $spacing-4;
    padding: $card-padding;
    border-bottom: 1px solid $gray-100;
  }

  &__header-content {
    flex: 1;
    min-width: 0;
  }

  &__title-wrapper {
    display: flex;
    align-items: center;
    gap: $spacing-3;
  }

  &__icon {
    font-size: $font-size-lg;
    color: $accent;
  }

  &__title {
    font-family: $font-heading;
    font-size: $font-size-lg;
    font-weight: $font-weight-semibold;
    color: $primary;
    margin: 0;
    line-height: $line-height-tight;
  }

  &__subtitle {
    font-size: $font-size-sm;
    color: $gray-500;
    margin: $spacing-1 0 0;
  }

  &__actions {
    display: flex;
    align-items: center;
    gap: $spacing-2;
    flex-shrink: 0;
  }

  &__body {
    padding: $card-padding;

    &--no-padding {
      padding: 0;
    }
  }

  &__footer {
    padding: $card-padding;
    border-top: 1px solid $gray-100;
    background-color: $gray-50;
  }
}
</style>
