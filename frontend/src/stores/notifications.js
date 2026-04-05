import { defineStore } from 'pinia';
import { ref } from 'vue';

export const useNotificationStore = defineStore('notifications', () => {
  const notifications = ref([]);
  let idCounter = 0;

  const add = (notification) => {
    const id = ++idCounter;
    const newNotification = {
      id,
      type: notification.type || 'info',
      title: notification.title || '',
      message: notification.message || '',
      duration: notification.duration ?? 4000,
      dismissible: notification.dismissible ?? true
    };

    notifications.value.push(newNotification);

    // Auto-dismiss after duration
    if (newNotification.duration > 0) {
      setTimeout(() => {
        dismiss(id);
      }, newNotification.duration);
    }

    return id;
  };

  const dismiss = (id) => {
    const index = notifications.value.findIndex(n => n.id === id);
    if (index !== -1) {
      notifications.value.splice(index, 1);
    }
  };

  const dismissAll = () => {
    notifications.value = [];
  };

  // Convenience methods
  const success = (message, title = 'Success') => {
    return add({ type: 'success', title, message });
  };

  const error = (message, title = 'Error') => {
    return add({ type: 'error', title, message, duration: 6000 });
  };

  const warning = (message, title = 'Warning') => {
    return add({ type: 'warning', title, message });
  };

  const info = (message, title = 'Info') => {
    return add({ type: 'info', title, message });
  };

  return {
    notifications,
    add,
    dismiss,
    dismissAll,
    success,
    error,
    warning,
    info
  };
});

// Alias for plural naming convention
export const useNotificationsStore = useNotificationStore;
