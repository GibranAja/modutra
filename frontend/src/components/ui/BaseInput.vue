<template>
  <div class="input-group" :class="{ 'input-group--error': error }">
    <label v-if="label" :for="inputId" class="input-group__label">
      {{ label }}
      <span v-if="required" class="input-group__required">*</span>
    </label>

    <div class="input-wrapper" :class="{ 'input-wrapper--focused': isFocused }">
      <span v-if="prefixIcon" class="input-wrapper__prefix">
        <i :class="prefixIcon"></i>
      </span>

      <input
        :id="inputId"
        ref="inputRef"
        :type="type"
        :value="modelValue"
        :placeholder="placeholder"
        :disabled="disabled"
        :readonly="readonly"
        :required="required"
        :min="min"
        :max="max"
        :step="step"
        class="input-field"
        @input="$emit('update:modelValue', $event.target.value)"
        @focus="isFocused = true"
        @blur="handleBlur"
      />

      <span v-if="suffixIcon" class="input-wrapper__suffix">
        <i :class="suffixIcon"></i>
      </span>
    </div>

    <Transition name="slide-down">
      <p v-if="error" class="input-group__error">
        <i class="fas fa-exclamation-circle"></i>
        {{ error }}
      </p>
    </Transition>

    <p v-if="hint && !error" class="input-group__hint">{{ hint }}</p>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';

const props = defineProps({
  modelValue: {
    type: [String, Number],
    default: ''
  },
  type: {
    type: String,
    default: 'text'
  },
  label: {
    type: String,
    default: ''
  },
  placeholder: {
    type: String,
    default: ''
  },
  error: {
    type: String,
    default: ''
  },
  hint: {
    type: String,
    default: ''
  },
  prefixIcon: {
    type: String,
    default: ''
  },
  suffixIcon: {
    type: String,
    default: ''
  },
  disabled: {
    type: Boolean,
    default: false
  },
  readonly: {
    type: Boolean,
    default: false
  },
  required: {
    type: Boolean,
    default: false
  },
  min: {
    type: [String, Number],
    default: null
  },
  max: {
    type: [String, Number],
    default: null
  },
  step: {
    type: [String, Number],
    default: null
  }
});

const emit = defineEmits(['update:modelValue', 'blur']);

const inputRef = ref(null);
const isFocused = ref(false);

const inputId = computed(() =>
  `input-${Math.random().toString(36).substring(7)}`
);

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
.input-group {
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

  &__error {
    display: flex;
    align-items: center;
    gap: $spacing-2;
    font-size: $font-size-sm;
    color: $danger;
    margin: 0;

    i {
      font-size: $font-size-xs;
    }
  }

  &__hint {
    font-size: $font-size-sm;
    color: $gray-500;
    margin: 0;
  }

  &--error {
    .input-wrapper {
      border-color: $danger;

      &--focused {
        box-shadow: 0 0 0 3px rgba($danger, 0.2);
      }
    }
  }
}

.input-wrapper {
  display: flex;
  align-items: center;
  background-color: white;
  border: $border-width-2 solid $gray-300;
  border-radius: $radius-md;
  transition: all $transition-fast $ease-out;

  &:hover:not(:has(:disabled)) {
    border-color: $gray-400;
  }

  &--focused {
    border-color: $primary;
    box-shadow: $focus-ring;
  }

  &__prefix,
  &__suffix {
    display: flex;
    align-items: center;
    padding: 0 $spacing-3;
    color: $gray-500;
  }

  &__prefix {
    padding-right: 0;
  }

  &__suffix {
    padding-left: 0;
  }
}

.input-field {
  flex: 1;
  height: $input-height;
  padding: $input-padding;
  border: none;
  background: transparent;
  font-family: $font-primary;
  font-size: $font-size-base;
  color: $gray-800;
  outline: none;

  &::placeholder {
    color: $gray-400;
  }

  &:disabled {
    background-color: $gray-100;
    cursor: not-allowed;
  }

  // Remove number input spinners
  &[type="number"] {
    -moz-appearance: textfield;

    &::-webkit-outer-spin-button,
    &::-webkit-inner-spin-button {
      -webkit-appearance: none;
      margin: 0;
    }
  }
}

// Animation
.slide-down-enter-active,
.slide-down-leave-active {
  transition: all $transition-fast $ease-out;
}

.slide-down-enter-from,
.slide-down-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
