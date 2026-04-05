<template>
  <div id="app" class="app">
    <Transition name="fade" mode="out-in">
      <AppLayout v-if="!isLoading">
        <RouterView v-slot="{ Component, route }">
          <Transition name="slide-fade" mode="out-in">
            <component :is="Component" :key="route.path" />
          </Transition>
        </RouterView>
      </AppLayout>
      <LoadingScreen v-else />
    </Transition>

    <!-- Global notification toast -->
    <NotificationToast />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useSettingsStore } from '@/stores/settings';
import AppLayout from '@/components/layout/AppLayout.vue';
import LoadingScreen from '@/components/common/LoadingScreen.vue';
import NotificationToast from '@/components/common/NotificationToast.vue';

const settingsStore = useSettingsStore();
const isLoading = ref(true);

onMounted(async () => {
  try {
    await settingsStore.fetchSettings();
  } catch (error) {
    console.error('Failed to load settings:', error);
  } finally {
    // Minimum loading time for smooth UX (Doherty Threshold)
    setTimeout(() => {
      isLoading.value = false;
    }, 500);
  }
});
</script>

<style lang="scss">
.app {
  min-height: 100vh;
  background-color: $ivory-white;
}

// Page transition animations
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.slide-fade-enter-active {
  transition: all 0.3s ease-out;
}

.slide-fade-leave-active {
  transition: all 0.2s ease-in;
}

.slide-fade-enter-from {
  transform: translateX(20px);
  opacity: 0;
}

.slide-fade-leave-to {
  transform: translateX(-20px);
  opacity: 0;
}
</style>
