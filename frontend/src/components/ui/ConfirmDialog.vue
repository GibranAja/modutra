<template>
  <BaseModal v-model="isOpen" :title="title" :size="size" :closable="closable">
    <div class="confirm-dialog">
      <div v-if="icon" class="confirm-dialog__icon" :class="iconColorClass">
        <i :class="icon"></i>
      </div>

      <p v-if="message" class="confirm-dialog__message">{{ message }}</p>

      <slot></slot>
    </div>

    <template #footer>
      <BaseButton
        variant="ghost"
        @click="handleCancel"
        :disabled="loading"
      >
        {{ cancelText }}
      </BaseButton>
      <BaseButton
        :variant="confirmVariant"
        @click="handleConfirm"
        :loading="loading"
        :disabled="loading"
      >
        {{ confirmText }}
      </BaseButton>
    </template>
  </BaseModal>
</template>

<script setup>
import { computed } from 'vue';
import BaseModal from './BaseModal.vue';
import BaseButton from './BaseButton.vue';

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  title: {
    type: String,
    default: 'Confirm Action'
  },
  message: {
    type: String,
    default: ''
  },
  icon: {
    type: String,
    default: ''
  },
  type: {
    type: String,
    default: 'default',
    validator: (value) => ['default', 'danger', 'warning', 'success'].includes(value)
  },
  confirmText: {
    type: String,
    default: 'Confirm'
  },
  cancelText: {
    type: String,
    default: 'Cancel'
  },
  size: {
    type: String,
    default: 'small'
  },
  closable: {
    type: Boolean,
    default: true
  },
  loading: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(['update:modelValue', 'confirm', 'cancel']);

const isOpen = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
});

const confirmVariant = computed(() => {
  const variants = {
    default: 'primary',
    danger: 'danger',
    warning: 'primary',
    success: 'primary'
  };
  return variants[props.type];
});

const iconColorClass = computed(() => `confirm-dialog__icon--${props.type}`);

const handleConfirm = () => {
  emit('confirm');
};

const handleCancel = () => {
  isOpen.value = false;
  emit('cancel');
};
</script>

<style lang="scss" scoped>
.confirm-dialog {
  text-align: center;
  padding: $spacing-2 0;

  &__icon {
    width: 64px;
    height: 64px;
    border-radius: $radius-full;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 auto $spacing-4;
    font-size: $font-size-2xl;

    &--default {
      background-color: rgba($primary, 0.1);
      color: $primary;
    }

    &--danger {
      background-color: rgba($danger, 0.1);
      color: $danger;
    }

    &--warning {
      background-color: rgba($warning, 0.1);
      color: $warning;
    }

    &--success {
      background-color: rgba($success, 0.1);
      color: $success;
    }
  }

  &__message {
    font-size: $font-size-base;
    color: $gray-600;
    line-height: $line-height-relaxed;
    margin: 0;
  }
}
</style>
