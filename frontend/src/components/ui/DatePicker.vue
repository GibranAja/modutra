<template>
  <div class="date-picker" :class="containerClasses">
    <label v-if="label" :for="inputId" class="date-picker__label">
      {{ label }}
      <span v-if="required" class="date-picker__required">*</span>
    </label>

    <div class="date-picker__wrapper">
      <div class="date-picker__prefix">
        <i class="fas fa-calendar-alt"></i>
      </div>

      <input
        :id="inputId"
        ref="inputRef"
        type="date"
        :value="modelValue"
        class="date-picker__input"
        :disabled="disabled"
        :required="required"
        :min="min"
        :max="max"
        v-bind="$attrs"
        @input="handleInput"
        @focus="isFocused = true"
        @blur="handleBlur"
      />
    </div>

    <p v-if="error" class="date-picker__error">
      <i class="fas fa-exclamation-circle"></i>
      {{ error }}
    </p>
    <p v-else-if="hint" class="date-picker__hint">{{ hint }}</p>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';

const props = defineProps({
  modelValue: {
    type: String,
    default: ''
  },
  label: {
    type: String,
    default: ''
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
  min: {
    type: String,
    default: ''
  },
  max: {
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

const inputRef = ref(null);
const isFocused = ref(false);

const inputId = computed(() =>
  props.id || `date-${Math.random().toString(36).substr(2, 9)}`
);

const containerClasses = computed(() => [
  `date-picker--${props.size}`,
  `date-picker--${props.variant}`,
  {
    'date-picker--disabled': props.disabled,
    'date-picker--error': !!props.error,
    'date-picker--focused': isFocused.value,
    'date-picker--has-value': !!props.modelValue
  }
]);

const handleInput = (event) => {
  emit('update:modelValue', event.target.value);
  emit('change', event.target.value);
};

const handleBlur = (event) => {
  isFocused.value = false;
  emit('blur', event);
};

const focus = () => {
  inputRef.value?.focus();
};

defineExpose({ focus });
</script>

<style lang="scss" scoped>
.date-picker {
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
    cursor: pointer;

    &::-webkit-calendar-picker-indicator {
      cursor: pointer;
      opacity: 0.6;
      transition: opacity $transition-fast;

      &:hover {
        opacity: 1;
      }
    }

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
    .date-picker__input {
      padding: $spacing-2 $spacing-3 $spacing-2 $spacing-9;
      font-size: $font-size-sm;
    }

    .date-picker__prefix {
      left: $spacing-3;
      font-size: $font-size-sm;
    }
  }

  &--medium {
    .date-picker__input {
      padding: $spacing-3 $spacing-4 $spacing-3 $spacing-11;
      font-size: $font-size-base;
    }
  }

  &--large {
    .date-picker__input {
      padding: $spacing-4 $spacing-5 $spacing-4 $spacing-13;
      font-size: $font-size-lg;
    }

    .date-picker__prefix {
      left: $spacing-5;
    }
  }

  // Variants
  &--filled {
    .date-picker__input {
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
    .date-picker__input {
      border-color: $danger;

      &:focus {
        box-shadow: 0 0 0 3px rgba($danger, 0.15);
      }
    }
  }

  &--focused {
    .date-picker__prefix {
      color: $primary;
    }
  }

  &--disabled {
    opacity: 0.7;
  }
}
</style>
