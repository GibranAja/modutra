<template>
  <div class="account-picker">
    <label v-if="label" :for="pickerId" class="account-picker__label">
      {{ label }}
      <span v-if="required" class="account-picker__required">*</span>
    </label>

    <div
      ref="triggerRef"
      class="account-picker__trigger"
      :class="triggerClasses"
      :tabindex="disabled ? -1 : 0"
      @click="toggleDropdown"
      @keydown.enter.prevent="toggleDropdown"
      @keydown.space.prevent="toggleDropdown"
      @keydown.escape="closeDropdown"
    >
      <div
        v-if="selectedAccount"
        class="account-picker__selected"
      >
        <div
          class="account-picker__icon"
          :style="{ backgroundColor: getAccountColor(selectedAccount.type) }"
        >
          <i :class="getAccountIcon(selectedAccount.type)"></i>
        </div>
        <div class="account-picker__info">
          <span class="account-picker__name">{{ selectedAccount.name }}</span>
          <span v-if="showBalance" class="account-picker__balance">
            {{ formatCurrency(selectedAccount.currentBalance) }}
          </span>
        </div>
      </div>
      <span v-else class="account-picker__placeholder">{{ placeholder }}</span>

      <i class="fas fa-chevron-down account-picker__arrow"></i>
    </div>

    <Teleport to="body">
      <Transition name="dropdown">
        <div
          v-if="isOpen"
          ref="dropdownRef"
          class="account-picker__dropdown"
          :style="dropdownStyles"
        >
          <div class="account-picker__list">
            <button
              v-for="account in activeAccounts"
              :key="account.id"
              type="button"
              class="account-picker__option"
              :class="{ 'account-picker__option--selected': modelValue === account.id }"
              @click="selectAccount(account)"
            >
              <div
                class="account-picker__option-icon"
                :style="{ backgroundColor: getAccountColor(account.type) }"
              >
                <i :class="getAccountIcon(account.type)"></i>
              </div>
              <div class="account-picker__option-info">
                <span class="account-picker__option-name">{{ account.name }}</span>
                <span class="account-picker__option-type">{{ formatAccountType(account.type) }}</span>
              </div>
              <div class="account-picker__option-balance">
                {{ formatCurrency(account.currentBalance) }}
              </div>
              <i v-if="modelValue === account.id" class="fas fa-check account-picker__check"></i>
            </button>

            <div v-if="activeAccounts.length === 0" class="account-picker__empty">
              No accounts available
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <p v-if="error" class="account-picker__error">
      <i class="fas fa-exclamation-circle"></i>
      {{ error }}
    </p>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { useSettingsStore } from '@/stores/settings';

const props = defineProps({
  modelValue: {
    type: String,
    default: ''
  },
  accounts: {
    type: Array,
    required: true
  },
  label: {
    type: String,
    default: ''
  },
  placeholder: {
    type: String,
    default: 'Select an account'
  },
  showBalance: {
    type: Boolean,
    default: true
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
  }
});

const emit = defineEmits(['update:modelValue', 'change']);

const settingsStore = useSettingsStore();

const triggerRef = ref(null);
const dropdownRef = ref(null);
const isOpen = ref(false);
const dropdownStyles = ref({});

const pickerId = computed(() =>
  `account-picker-${Math.random().toString(36).substr(2, 9)}`
);

const activeAccounts = computed(() =>
  props.accounts.filter(a => a.isActive !== false)
);

const selectedAccount = computed(() =>
  props.accounts.find(a => a.id === props.modelValue)
);

const triggerClasses = computed(() => ({
  'account-picker__trigger--open': isOpen.value,
  'account-picker__trigger--disabled': props.disabled,
  'account-picker__trigger--error': !!props.error,
  'account-picker__trigger--has-value': !!selectedAccount.value
}));

const formatCurrency = (amount) => {
  return settingsStore.formatCurrency(amount || 0);
};

const getAccountIcon = (type) => {
  const icons = {
    cash: 'fas fa-wallet',
    bank: 'fas fa-university',
    credit_card: 'fas fa-credit-card',
    e_wallet: 'fas fa-mobile-alt',
    investment: 'fas fa-chart-line',
    savings: 'fas fa-piggy-bank'
  };
  return icons[type] || 'fas fa-wallet';
};

const getAccountColor = (type) => {
  const colors = {
    cash: '#22c55e',
    bank: '#3b82f6',
    credit_card: '#ef4444',
    e_wallet: '#8b5cf6',
    investment: '#f59e0b',
    savings: '#06b6d4'
  };
  return colors[type] || '#6b7280';
};

const formatAccountType = (type) => {
  const types = {
    cash: 'Cash',
    bank: 'Bank Account',
    credit_card: 'Credit Card',
    e_wallet: 'E-Wallet',
    investment: 'Investment',
    savings: 'Savings'
  };
  return types[type] || type;
};

const updateDropdownPosition = () => {
  if (!triggerRef.value) return;

  const rect = triggerRef.value.getBoundingClientRect();
  const spaceBelow = window.innerHeight - rect.bottom;
  const dropdownHeight = 280;

  dropdownStyles.value = {
    position: 'fixed',
    left: `${rect.left}px`,
    width: `${rect.width}px`,
    zIndex: 9999
  };

  if (spaceBelow < dropdownHeight && rect.top > dropdownHeight) {
    dropdownStyles.value.bottom = `${window.innerHeight - rect.top + 4}px`;
  } else {
    dropdownStyles.value.top = `${rect.bottom + 4}px`;
  }
};

const toggleDropdown = () => {
  if (props.disabled) return;

  if (isOpen.value) {
    closeDropdown();
  } else {
    openDropdown();
  }
};

const openDropdown = () => {
  isOpen.value = true;
  updateDropdownPosition();
};

const closeDropdown = () => {
  isOpen.value = false;
};

const selectAccount = (account) => {
  emit('update:modelValue', account.id);
  emit('change', account);
  closeDropdown();
};

const handleClickOutside = (event) => {
  if (
    isOpen.value &&
    triggerRef.value &&
    dropdownRef.value &&
    !triggerRef.value.contains(event.target) &&
    !dropdownRef.value.contains(event.target)
  ) {
    closeDropdown();
  }
};

watch(isOpen, (open) => {
  if (open) {
    window.addEventListener('scroll', updateDropdownPosition, true);
    window.addEventListener('resize', updateDropdownPosition);
  } else {
    window.removeEventListener('scroll', updateDropdownPosition, true);
    window.removeEventListener('resize', updateDropdownPosition);
  }
});

onMounted(() => {
  document.addEventListener('click', handleClickOutside);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside);
  window.removeEventListener('scroll', updateDropdownPosition, true);
  window.removeEventListener('resize', updateDropdownPosition);
});
</script>

<style lang="scss" scoped>
.account-picker {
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

  &__trigger {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: $spacing-3 $spacing-4;
    border: 1px solid $gray-300;
    border-radius: $radius-lg;
    background-color: white;
    cursor: pointer;
    transition: all $transition-fast;

    &:hover:not(&--disabled) {
      border-color: $gray-400;
    }

    &:focus {
      outline: none;
      border-color: $primary;
      box-shadow: 0 0 0 3px rgba($primary, 0.15);
    }

    &--open {
      border-color: $primary;
      box-shadow: 0 0 0 3px rgba($primary, 0.15);
    }

    &--disabled {
      background-color: $gray-100;
      cursor: not-allowed;
      opacity: 0.7;
    }

    &--error {
      border-color: $danger;

      &:focus {
        box-shadow: 0 0 0 3px rgba($danger, 0.15);
      }
    }
  }

  &__selected {
    display: flex;
    align-items: center;
    gap: $spacing-3;
  }

  &__icon {
    width: 32px;
    height: 32px;
    border-radius: $radius-md;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-size: $font-size-sm;
  }

  &__info {
    display: flex;
    flex-direction: column;
    gap: $spacing-1;
  }

  &__name {
    font-size: $font-size-base;
    color: $gray-800;
  }

  &__balance {
    font-size: $font-size-xs;
    color: $gray-500;
  }

  &__placeholder {
    color: $gray-400;
  }

  &__arrow {
    color: $gray-400;
    transition: transform $transition-fast;

    .account-picker__trigger--open & {
      transform: rotate(180deg);
    }
  }

  &__dropdown {
    background-color: white;
    border: 1px solid $gray-200;
    border-radius: $radius-lg;
    box-shadow: $shadow-lg;
    max-height: 280px;
    overflow: hidden;
  }

  &__list {
    overflow-y: auto;
    padding: $spacing-2;
    max-height: 276px;
  }

  &__option {
    display: flex;
    align-items: center;
    gap: $spacing-3;
    width: 100%;
    padding: $spacing-3;
    border: none;
    border-radius: $radius-md;
    background-color: transparent;
    cursor: pointer;
    transition: background-color $transition-fast;

    &:hover {
      background-color: $gray-50;
    }

    &--selected {
      background-color: rgba($primary, 0.05);

      &:hover {
        background-color: rgba($primary, 0.1);
      }
    }
  }

  &__option-icon {
    width: 36px;
    height: 36px;
    border-radius: $radius-md;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-size: $font-size-sm;
    flex-shrink: 0;
  }

  &__option-info {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: $spacing-1;
    text-align: left;
  }

  &__option-name {
    font-size: $font-size-sm;
    font-weight: $font-weight-medium;
    color: $gray-700;
  }

  &__option-type {
    font-size: $font-size-xs;
    color: $gray-500;
  }

  &__option-balance {
    font-family: $font-heading;
    font-size: $font-size-sm;
    font-weight: $font-weight-semibold;
    color: $primary;
    margin-right: $spacing-2;
  }

  &__check {
    color: $primary;
    font-size: $font-size-sm;
  }

  &__empty {
    padding: $spacing-6;
    text-align: center;
    color: $gray-500;
    font-size: $font-size-sm;
  }

  &__error {
    font-size: $font-size-xs;
    color: $danger;
    margin: 0;
    display: flex;
    align-items: center;
    gap: $spacing-1;
  }
}

// Dropdown transition
.dropdown-enter-active,
.dropdown-leave-active {
  transition: all $transition-fast;
}

.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
