<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="modelValue" class="modal-overlay" @click.self="handleOverlayClick">
        <div
          class="modal"
          :class="[sizeClass, { 'modal--closable': closable }]"
          role="dialog"
          :aria-modal="true"
          :aria-labelledby="titleId"
        >
          <header v-if="$slots.header || title" class="modal__header">
            <slot name="header">
              <h2 :id="titleId" class="modal__title">{{ title }}</h2>
            </slot>
            <button
              v-if="closable"
              type="button"
              class="modal__close"
              @click="close"
              aria-label="Close modal"
            >
              <i class="fas fa-times"></i>
            </button>
          </header>

          <div class="modal__body">
            <slot></slot>
          </div>

          <footer v-if="$slots.footer" class="modal__footer">
            <slot name="footer"></slot>
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { computed, watch, onMounted, onBeforeUnmount } from 'vue';

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  title: {
    type: String,
    default: ''
  },
  size: {
    type: String,
    default: 'medium',
    validator: (value) => ['small', 'medium', 'large', 'full'].includes(value)
  },
  closable: {
    type: Boolean,
    default: true
  },
  closeOnOverlay: {
    type: Boolean,
    default: true
  },
  closeOnEscape: {
    type: Boolean,
    default: true
  }
});

const emit = defineEmits(['update:modelValue', 'close']);

const titleId = computed(() => `modal-title-${Math.random().toString(36).substr(2, 9)}`);

const sizeClass = computed(() => `modal--${props.size}`);

const close = () => {
  emit('update:modelValue', false);
  emit('close');
};

const handleOverlayClick = () => {
  if (props.closeOnOverlay && props.closable) {
    close();
  }
};

const handleEscape = (event) => {
  if (event.key === 'Escape' && props.closeOnEscape && props.closable && props.modelValue) {
    close();
  }
};

watch(() => props.modelValue, (isOpen) => {
  if (isOpen) {
    document.body.style.overflow = 'hidden';
  } else {
    document.body.style.overflow = '';
  }
});

onMounted(() => {
  document.addEventListener('keydown', handleEscape);
});

onBeforeUnmount(() => {
  document.removeEventListener('keydown', handleEscape);
  document.body.style.overflow = '';
});
</script>

<style lang="scss" scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background-color: rgba($gray-900, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: $spacing-4;
  z-index: $z-modal;
  backdrop-filter: blur(4px);
}

.modal {
  background-color: white;
  border-radius: $radius-xl;
  box-shadow: $shadow-xl;
  display: flex;
  flex-direction: column;
  max-height: calc(100vh - $spacing-8);
  width: 100%;
  overflow: hidden;

  &--small {
    max-width: 400px;
  }

  &--medium {
    max-width: 560px;
  }

  &--large {
    max-width: 800px;
  }

  &--full {
    max-width: calc(100vw - $spacing-8);
    max-height: calc(100vh - $spacing-8);
  }

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: $spacing-5 $spacing-6;
    border-bottom: 1px solid $gray-200;
    flex-shrink: 0;
  }

  &__title {
    font-family: $font-heading;
    font-size: $font-size-xl;
    font-weight: $font-weight-bold;
    color: $primary;
    margin: 0;
  }

  &__close {
    width: 36px;
    height: 36px;
    border-radius: $radius-lg;
    border: none;
    background-color: transparent;
    color: $gray-500;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all $transition-fast;
    margin-left: $spacing-4;

    &:hover {
      background-color: $gray-100;
      color: $gray-700;
    }

    &:focus-visible {
      outline: 2px solid $accent;
      outline-offset: 2px;
    }
  }

  &__body {
    flex: 1;
    padding: $spacing-6;
    overflow-y: auto;
  }

  &__footer {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: $spacing-3;
    padding: $spacing-4 $spacing-6;
    border-top: 1px solid $gray-200;
    background-color: $gray-50;
    flex-shrink: 0;
  }
}

// Modal transition
.modal-enter-active {
  transition: opacity $transition-base;

  .modal {
    transition: transform $transition-base $ease-out, opacity $transition-base;
  }
}

.modal-leave-active {
  transition: opacity $transition-base;

  .modal {
    transition: transform $transition-base $ease-out, opacity $transition-base;
  }
}

.modal-enter-from {
  opacity: 0;

  .modal {
    opacity: 0;
    transform: scale(0.95) translateY(-20px);
  }
}

.modal-leave-to {
  opacity: 0;

  .modal {
    opacity: 0;
    transform: scale(0.95) translateY(-20px);
  }
}
</style>
