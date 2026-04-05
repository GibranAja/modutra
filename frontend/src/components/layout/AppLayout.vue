<template>
  <div class="app-layout">
    <!-- Sidebar Navigation -->
    <aside
      class="sidebar"
      :class="{ 'sidebar--collapsed': isCollapsed }"
    >
      <div class="sidebar__header">
        <RouterLink to="/" class="sidebar__logo">
          <div class="sidebar__logo-icon">
            <i class="fas fa-chart-line"></i>
          </div>
          <Transition name="fade">
            <span v-if="!isCollapsed" class="sidebar__logo-text">Modutra</span>
          </Transition>
        </RouterLink>
      </div>

      <nav class="sidebar__nav">
        <ul class="sidebar__menu">
          <li v-for="item in menuItems" :key="item.path">
            <RouterLink
              :to="item.path"
              class="sidebar__link"
              :class="{ 'sidebar__link--active': isActive(item.path) }"
            >
              <i :class="item.icon" class="sidebar__link-icon"></i>
              <Transition name="fade">
                <span v-if="!isCollapsed" class="sidebar__link-text">{{ item.label }}</span>
              </Transition>
            </RouterLink>
          </li>
        </ul>
      </nav>

      <div class="sidebar__footer">
        <button
          class="sidebar__toggle"
          @click="toggleSidebar"
          :aria-label="isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'"
        >
          <i :class="isCollapsed ? 'fas fa-chevron-right' : 'fas fa-chevron-left'"></i>
        </button>
      </div>
    </aside>

    <!-- Main Content Area -->
    <div class="main-wrapper">
      <!-- Top Header -->
      <header class="header">
        <div class="header__left">
          <h1 class="header__title">{{ currentPageTitle }}</h1>
        </div>

        <div class="header__right">
          <!-- Quick Add Button -->
          <RouterLink to="/transactions" class="header__quick-add">
            <i class="fas fa-plus"></i>
            <span>Add Transaction</span>
          </RouterLink>

          <!-- Notifications -->
          <button class="header__notification" @click="toggleNotifications">
            <i class="fas fa-bell"></i>
            <span v-if="unreadAlerts > 0" class="header__notification-badge">
              {{ unreadAlerts }}
            </span>
          </button>

          <!-- Settings -->
          <RouterLink to="/settings" class="header__settings">
            <i class="fas fa-cog"></i>
          </RouterLink>
        </div>
      </header>

      <!-- Page Content -->
      <main class="content">
        <slot></slot>
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useRoute } from 'vue-router';
import { useBudgetStore } from '@/stores/budgets';

const route = useRoute();
const budgetStore = useBudgetStore();

const isCollapsed = ref(false);

const menuItems = [
  { path: '/', label: 'Dashboard', icon: 'fas fa-home' },
  { path: '/transactions', label: 'Transactions', icon: 'fas fa-exchange-alt' },
  { path: '/budgets', label: 'Budgets', icon: 'fas fa-wallet' },
  { path: '/categories', label: 'Categories', icon: 'fas fa-tags' },
  { path: '/accounts', label: 'Accounts', icon: 'fas fa-university' },
  { path: '/recurring', label: 'Recurring', icon: 'fas fa-redo' },
  { path: '/reports', label: 'Reports', icon: 'fas fa-chart-bar' },
];

const currentPageTitle = computed(() => route.meta.title || 'Dashboard');

const unreadAlerts = computed(() => budgetStore.unreadAlerts.length);

const isActive = (path) => {
  if (path === '/') {
    return route.path === '/';
  }
  return route.path.startsWith(path);
};

const toggleSidebar = () => {
  isCollapsed.value = !isCollapsed.value;
};

const toggleNotifications = () => {
  // TODO: Implement notification panel
};
</script>

<style lang="scss" scoped>
.app-layout {
  display: flex;
  min-height: 100vh;
  overflow-x: hidden;
  width: 100%;
}

// Sidebar
.sidebar {
  position: fixed;
  left: 0;
  top: 0;
  bottom: 0;
  width: $sidebar-width;
  background-color: $primary;
  display: flex;
  flex-direction: column;
  transition: width $transition-slow $ease-out;
  z-index: $z-sticky;

  &--collapsed {
    width: $sidebar-collapsed-width;
  }

  &__header {
    padding: $spacing-6 $spacing-4;
    border-bottom: 1px solid rgba(white, 0.1);
  }

  &__logo {
    display: flex;
    align-items: center;
    gap: $spacing-3;
    text-decoration: none;
  }

  &__logo-icon {
    width: 40px;
    height: 40px;
    background-color: $accent;
    border-radius: $radius-lg;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-size: $font-size-lg;
    flex-shrink: 0;
  }

  &__logo-text {
    font-family: $font-heading;
    font-size: $font-size-xl;
    font-weight: $font-weight-bold;
    color: white;
    white-space: nowrap;
  }

  &__nav {
    flex: 1;
    padding: $spacing-4 0;
    overflow-y: auto;
  }

  &__menu {
    display: flex;
    flex-direction: column;
    gap: $spacing-1;
  }

  &__link {
    display: flex;
    align-items: center;
    gap: $spacing-3;
    padding: $spacing-3 $spacing-4;
    margin: 0 $spacing-2;
    border-radius: $radius-md;
    color: rgba(white, 0.7);
    text-decoration: none;
    transition: all $transition-fast $ease-out;

    &:hover {
      background-color: rgba(white, 0.1);
      color: white;
    }

    &--active {
      background-color: rgba($accent, 0.2);
      color: $accent;

      .sidebar__link-icon {
        color: $accent;
      }
    }
  }

  &__link-icon {
    width: 20px;
    text-align: center;
    font-size: $font-size-base;
    flex-shrink: 0;
  }

  &__link-text {
    font-size: $font-size-sm;
    font-weight: $font-weight-medium;
    white-space: nowrap;
  }

  &__footer {
    padding: $spacing-4;
    border-top: 1px solid rgba(white, 0.1);
  }

  &__toggle {
    width: 100%;
    padding: $spacing-2;
    border-radius: $radius-md;
    color: rgba(white, 0.5);
    transition: all $transition-fast $ease-out;

    &:hover {
      background-color: rgba(white, 0.1);
      color: white;
    }
  }
}

// Main Wrapper
.main-wrapper {
  flex: 1;
  margin-left: $sidebar-width;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-width: 0;
  transition: margin-left $transition-slow $ease-out;

  .sidebar--collapsed ~ & {
    margin-left: $sidebar-collapsed-width;
  }
}

// Header
.header {
  height: $header-height;
  background-color: white;
  border-bottom: 1px solid $gray-200;
  padding: 0 $spacing-6;
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: sticky;
  top: 0;
  z-index: $z-sticky;

  &__title {
    font-family: $font-heading;
    font-size: $font-size-xl;
    font-weight: $font-weight-semibold;
    color: $primary;
    margin: 0;
  }

  &__right {
    display: flex;
    align-items: center;
    gap: $spacing-3;
  }

  &__quick-add {
    display: inline-flex;
    align-items: center;
    gap: $spacing-2;
    padding: $spacing-2 $spacing-4;
    background-color: $accent;
    color: white;
    border-radius: $radius-md;
    font-size: $font-size-sm;
    font-weight: $font-weight-medium;
    text-decoration: none;
    transition: all $transition-fast $ease-out;

    &:hover {
      background-color: $accent-dark;
      transform: translateY(-1px);
    }

    i {
      font-size: $font-size-xs;
    }
  }

  &__notification,
  &__settings {
    width: 40px;
    height: 40px;
    border-radius: $radius-full;
    display: flex;
    align-items: center;
    justify-content: center;
    color: $gray-600;
    transition: all $transition-fast $ease-out;

    &:hover {
      background-color: $gray-100;
      color: $primary;
    }
  }

  &__notification {
    position: relative;
  }

  &__notification-badge {
    position: absolute;
    top: 4px;
    right: 4px;
    min-width: 18px;
    height: 18px;
    padding: 0 $spacing-1;
    background-color: $danger;
    color: white;
    font-size: $font-size-xs;
    font-weight: $font-weight-bold;
    border-radius: $radius-full;
    display: flex;
    align-items: center;
    justify-content: center;
  }
}

// Content
.content {
  flex: 1;
  padding: $spacing-6;
  max-width: $content-max-width;
  width: 100%;
  margin: 0 auto;
  min-width: 0;
  overflow-x: hidden;
}

// Transition
.fade-enter-active,
.fade-leave-active {
  transition: opacity $transition-fast $ease-out;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

// Responsive
@media (max-width: $breakpoint-lg) {
  .sidebar {
    transform: translateX(-100%);

    &--open {
      transform: translateX(0);
    }
  }

  .main-wrapper {
    margin-left: 0;
  }
}
</style>
