<template>
  <button
    :type="type"
    :class="buttonClasses"
    :disabled="disabled || loading"
    @click="$emit('click', $event)"
  >
    <span v-if="loading" class="btn__spinner">
      <i class="fas fa-spinner fa-spin"></i>
    </span>
    <i v-else-if="icon" :class="icon" class="btn__icon"></i>
    <span v-if="$slots.default" class="btn__text">
      <slot></slot>
    </span>
  </button>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  variant: {
    type: String,
    default: 'primary',
    validator: (v) => ['primary', 'secondary', 'outline', 'ghost', 'danger'].includes(v)
  },
  size: {
    type: String,
    default: 'md',
    validator: (v) => ['sm', 'md', 'lg', 'small', 'medium', 'large'].includes(v)
  },
  type: {
    type: String,
    default: 'button'
  },
  icon: {
    type: String,
    default: null
  },
  loading: {
    type: Boolean,
    default: false
  },
  disabled: {
    type: Boolean,
    default: false
  },
  block: {
    type: Boolean,
    default: false
  }
});

defineEmits(['click']);

const sizeMap = {
  small: 'sm',
  medium: 'md',
  large: 'lg',
  sm: 'sm',
  md: 'md',
  lg: 'lg'
};

const buttonClasses = computed(() => [
  'btn',
  `btn--${props.variant}`,
  `btn--${sizeMap[props.size] || 'md'}`,
  {
    'btn--loading': props.loading,
    'btn--disabled': props.disabled,
    'btn--block': props.block,
    'btn--icon-only': props.icon && !props.$slots?.default
  }
]);
</script>

<style lang="scss" scoped>
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: $spacing-2;
  font-family: $font-primary;
  font-weight: $font-weight-medium;
  text-decoration: none;
  border: $border-width-2 solid transparent;
  border-radius: $radius-md;
  cursor: pointer;
  transition: all $transition-fast $ease-out;
  white-space: nowrap;

  &:focus-visible {
    box-shadow: $focus-ring;
  }

  // Sizes
  &--sm {
    height: $btn-height-sm;
    padding: 0 $spacing-3;
    font-size: $font-size-sm;

    .btn__icon {
      font-size: $font-size-xs;
    }
  }

  &--md {
    height: $btn-height;
    padding: 0 $spacing-5;
    font-size: $font-size-sm;
  }

  &--lg {
    height: $btn-height-lg;
    padding: 0 $spacing-8;
    font-size: $font-size-base;
  }

  // Variants
  &--primary {
    background-color: $primary;
    color: white;
    border-color: $primary;

    &:hover:not(:disabled) {
      background-color: $primary-light;
      border-color: $primary-light;
      transform: translateY(-1px);
    }

    &:active:not(:disabled) {
      background-color: $primary-dark;
      transform: translateY(0);
    }
  }

  &--secondary {
    background-color: $accent;
    color: white;
    border-color: $accent;

    &:hover:not(:disabled) {
      background-color: $accent-dark;
      border-color: $accent-dark;
      transform: translateY(-1px);
    }
  }

  &--outline {
    background-color: transparent;
    color: $primary;
    border-color: $primary;

    &:hover:not(:disabled) {
      background-color: $primary;
      color: white;
    }
  }

  &--ghost {
    background-color: transparent;
    color: $gray-700;
    border-color: transparent;

    &:hover:not(:disabled) {
      background-color: $gray-100;
      color: $primary;
    }
  }

  &--danger {
    background-color: $danger;
    color: white;
    border-color: $danger;

    &:hover:not(:disabled) {
      background-color: darken($danger, 10%);
    }
  }

  // States
  &--disabled,
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  &--loading {
    pointer-events: none;
  }

  &--block {
    width: 100%;
  }

  &--icon-only {
    padding: 0;

    &.btn--sm { width: $btn-height-sm; }
    &.btn--md { width: $btn-height; }
    &.btn--lg { width: $btn-height-lg; }
  }

  &__spinner {
    animation: spin 1s linear infinite;
  }

  &__icon {
    font-size: $font-size-sm;
  }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
