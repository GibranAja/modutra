<template>
  <Teleport to="body">
    <TransitionGroup
      name="toast"
      tag="div"
      class="notification-container"
    >
      <div
        v-for="notification in notifications"
        :key="notification.id"
        class="notification-toast"
        :class="`notification-toast--${notification.type}`"
        role="alert"
      >
        <div class="notification-toast__icon">
          <i :class="getIcon(notification.type)"></i>
        </div>
        <div class="notification-toast__content">
          <h4 v-if="notification.title" class="notification-toast__title">
            {{ notification.title }}
          </h4>
          <p class="notification-toast__message">{{ notification.message }}</p>
        </div>
        <button
          v-if="notification.dismissible"
          class="notification-toast__close"
          @click="dismiss(notification.id)"
          aria-label="Dismiss notification"
        >
          <i class="fas fa-times"></i>
        </button>
      </div>
    </TransitionGroup>
  </Teleport>
</template>

<script setup>
import { computed } from 'vue';
import { useNotificationStore } from '@/stores/notifications';

const notificationStore = useNotificationStore();

const notifications = computed(() => notificationStore.notifications);

const getIcon = (type) => {
  const icons = {
    success: 'fas fa-check-circle',
    error: 'fas fa-exclamation-circle',
    warning: 'fas fa-exclamation-triangle',
    info: 'fas fa-info-circle'
  };
  return icons[type] || icons.info;
};

const dismiss = (id) => {
  notificationStore.dismiss(id);
};
</script>

<style lang="scss" scoped>
.notification-container {
  position: fixed;
  top: $spacing-4;
  right: $spacing-4;
  z-index: $z-toast;
  display: flex;
  flex-direction: column;
  gap: $spacing-3;
  max-width: 380px;
  width: 100%;
  pointer-events: none;
}

.notification-toast {
  display: flex;
  align-items: flex-start;
  gap: $spacing-3;
  padding: $spacing-4;
  background-color: white;
  border-radius: $radius-lg;
  box-shadow: $shadow-lg;
  pointer-events: auto;
  border-left: 4px solid;

  &--success {
    border-left-color: $success;

    .notification-toast__icon {
      color: $success;
    }
  }

  &--error {
    border-left-color: $danger;

    .notification-toast__icon {
      color: $danger;
    }
  }

  &--warning {
    border-left-color: $warning;

    .notification-toast__icon {
      color: $warning;
    }
  }

  &--info {
    border-left-color: $info;

    .notification-toast__icon {
      color: $info;
    }
  }

  &__icon {
    font-size: $font-size-lg;
    flex-shrink: 0;
    margin-top: 2px;
  }

  &__content {
    flex: 1;
    min-width: 0;
  }

  &__title {
    font-family: $font-heading;
    font-size: $font-size-sm;
    font-weight: $font-weight-semibold;
    color: $gray-800;
    margin: 0 0 $spacing-1;
  }

  &__message {
    font-size: $font-size-sm;
    color: $gray-600;
    margin: 0;
    line-height: $line-height-normal;
  }

  &__close {
    color: $gray-400;
    padding: $spacing-1;
    margin: -$spacing-1;
    transition: color $transition-fast $ease-out;

    &:hover {
      color: $gray-600;
    }
  }
}

// Transition animations
.toast-enter-active {
  animation: slideIn $transition-slow $ease-spring;
}

.toast-leave-active {
  animation: slideOut $transition-base $ease-out;
}

.toast-move {
  transition: transform $transition-slow $ease-out;
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateX(100%);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

@keyframes slideOut {
  from {
    opacity: 1;
    transform: translateX(0);
  }
  to {
    opacity: 0;
    transform: translateX(100%);
  }
}
</style>
