<template>
  <div class="base-select" :class="containerClasses">
    <label v-if="label" :for="selectId" class="base-select__label">
      {{ label }}
      <span v-if="required" class="base-select__required">*</span>
    </label>

    <div class="base-select__wrapper">
      <div v-if="$slots.prefix || prefixIcon" class="base-select__prefix">
        <slot name="prefix">
          <i v-if="prefixIcon" :class="prefixIcon"></i>
        </slot>
      </div>

      <select
        :id="selectId"
        ref="selectRef"
        v-model="model"
        class="base-select__input"
        :disabled="disabled"
        :required="required"
        v-bind="$attrs"
        @focus="isFocused = true"
        @blur="handleBlur"
      >
        <option v-if="placeholder" value="" disabled>
          {{ placeholder }}
        </option>
        <option
          v-for="option in normalizedOptions"
          :key="option.value"
          :value="option.value"
          :disabled="option.disabled"
        >
          {{ option.label }}
        </option>
      </select>

      <div class="base-select__arrow">
        <i class="fas fa-chevron-down"></i>
      </div>
    </div>

    <p v-if="error" class="base-select__error">
      <i class="fas fa-exclamation-circle"></i>
      {{ error }}
    </p>
    <p v-else-if="hint" class="base-select__hint">{{ hint }}</p>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';

const props = defineProps({
  modelValue: {
    type: [String, Number, Boolean, null],
    default: ''
  },
  label: {
    type: String,
    default: ''
  },
  placeholder: {
    type: String,
    default: 'Select an option'
  },
  options: {
    type: Array,
    required: true,
    // Can be array of strings/numbers or objects with { value, label, disabled? }
  },
  size: {
    type: String,
    default: 'medium',
    validator: (value) => ['small', 'medium', 'large'].includes(value)
  },
  variant: {
    type: String,
    default: 'default',
    validator: (value) => ['default', 'filled'].includes(value)
  },
  prefixIcon: {
    type: String,
    default: ''
  },
  disabled: {
    type: Boolean,
    default: false
  },
  required: {
    type: Boolean,
    default: false
  },
  error: {
    type: String,
    default: ''
  },
  hint: {
    type: String,
    default: ''
  },
  id: {
    type: String,
    default: ''
  }
});

const emit = defineEmits(['update:modelValue', 'change', 'blur']);

const selectRef = ref(null);
const isFocused = ref(false);

const selectId = computed(() =>
  props.id || `select-${Math.random().toString(36).substr(2, 9)}`
);

const model = computed({
  get: () => props.modelValue,
  set: (value) => {
    emit('update:modelValue', value);
    emit('change', value);
  }
});

const normalizedOptions = computed(() =>
  props.options.map(option => {
    if (typeof option === 'object' && option !== null) {
      return {
        value: option.value,
        label: option.label || option.name || option.value,
        disabled: option.disabled || false
      };
    }
    return {
      value: option,
      label: String(option),
      disabled: false
    };
  })
);

const containerClasses = computed(() => [
  `base-select--${props.size}`,
  `base-select--${props.variant}`,
  {
    'base-select--disabled': props.disabled,
    'base-select--error': !!props.error,
    'base-select--focused': isFocused.value,
    'base-select--has-prefix': !!props.prefixIcon,
    'base-select--has-value': props.modelValue !== ''
  }
]);

const handleBlur = (event) => {
  isFocused.value = false;
  emit('blur', event);
};

const focus = () => {
  selectRef.value?.focus();
};

defineExpose({ focus });
</script>

<style lang="scss" scoped>
.base-select {
  display: flex;
  flex-direction: column;
  gap: $spacing-2;

  &__label {
    font-size: $font-size-sm;
    font-weight: $font-weight-medium;
    color: $gray-700;
  }

  &__required {
    color: $danger;
    margin-left: $spacing-1;
  }

  &__wrapper {
    position: relative;
    display: flex;
    align-items: center;
  }

  &__prefix {
    position: absolute;
    left: $spacing-4;
    color: $gray-400;
    pointer-events: none;
    z-index: 1;
  }

  &__input {
    width: 100%;
    border: 1px solid $gray-300;
    border-radius: $radius-lg;
    background-color: white;
    color: $gray-800;
    font-family: $font-primary;
    transition: all $transition-fast;
    appearance: none;
    cursor: pointer;

    &:hover:not(:disabled) {
      border-color: $gray-400;
    }

    &:focus {
      outline: none;
      border-color: $primary;
      box-shadow: 0 0 0 3px rgba($primary, 0.15);
    }

    &:disabled {
      background-color: $gray-100;
      color: $gray-500;
      cursor: not-allowed;
    }

    option {
      padding: $spacing-2;
    }
  }

  &__arrow {
    position: absolute;
    right: $spacing-4;
    color: $gray-400;
    pointer-events: none;
    transition: transform $transition-fast;
  }

  &--focused &__arrow {
    color: $primary;
  }

  &__error,
  &__hint {
    font-size: $font-size-xs;
    margin: 0;
    display: flex;
    align-items: center;
    gap: $spacing-1;
  }

  &__error {
    color: $danger;
  }

  &__hint {
    color: $gray-500;
  }

  // Sizes
  &--small {
    .base-select__input {
      padding: $spacing-2 $spacing-10 $spacing-2 $spacing-3;
      font-size: $font-size-sm;
    }

    .base-select__prefix {
      left: $spacing-3;
      font-size: $font-size-sm;
    }

    &.base-select--has-prefix .base-select__input {
      padding-left: $spacing-9;
    }
  }

  &--medium {
    .base-select__input {
      padding: $spacing-3 $spacing-12 $spacing-3 $spacing-4;
      font-size: $font-size-base;
    }

    &.base-select--has-prefix .base-select__input {
      padding-left: $spacing-11;
    }
  }

  &--large {
    .base-select__input {
      padding: $spacing-4 $spacing-14 $spacing-4 $spacing-5;
      font-size: $font-size-lg;
    }

    .base-select__prefix {
      left: $spacing-5;
    }

    &.base-select--has-prefix .base-select__input {
      padding-left: $spacing-13;
    }
  }

  // Variants
  &--filled {
    .base-select__input {
      background-color: $gray-100;
      border-color: transparent;

      &:hover:not(:disabled) {
        background-color: $gray-200;
      }

      &:focus {
        background-color: white;
        border-color: $primary;
      }
    }
  }

  // States
  &--error {
    .base-select__input {
      border-color: $danger;

      &:focus {
        box-shadow: 0 0 0 3px rgba($danger, 0.15);
      }
    }
  }

  &--disabled {
    opacity: 0.7;
  }
}
</style>
