<template>
  <div class="settings-view">
    <!-- Header -->
    <header class="settings-view__header">
      <h1 class="settings-view__title">Settings</h1>
      <p class="settings-view__subtitle">Customize your Money Tracker experience</p>
    </header>

    <!-- Settings Sections -->
    <div class="settings-view__content">
      <!-- Profile Settings -->
      <BaseCard class="settings-view__section">
        <template #header>
          <div class="settings-view__section-header">
            <i class="fas fa-user"></i>
            <div>
              <h3 class="settings-view__section-title">Profile</h3>
              <p class="settings-view__section-description">
                Your personal information
              </p>
            </div>
          </div>
        </template>

        <div class="settings-view__form">
          <BaseInput
            v-model="settings.userName"
            label="Display Name"
            placeholder="Your name"
          />
        </div>
      </BaseCard>

      <!-- Currency Settings -->
      <BaseCard class="settings-view__section">
        <template #header>
          <div class="settings-view__section-header">
            <i class="fas fa-money-bill"></i>
            <div>
              <h3 class="settings-view__section-title">Currency</h3>
              <p class="settings-view__section-description">
                Set your default currency and format
              </p>
            </div>
          </div>
        </template>

        <div class="settings-view__form">
          <BaseSelect
            v-model="settings.currency"
            label="Currency"
            :options="currencyOptions"
          />
          <BaseSelect
            v-model="settings.currencyPosition"
            label="Currency Symbol Position"
            :options="currencyPositionOptions"
          />
          <BaseSelect
            v-model="settings.thousandsSeparator"
            label="Thousands Separator"
            :options="thousandsSeparatorOptions"
          />
          <BaseSelect
            v-model="settings.decimalSeparator"
            label="Decimal Separator"
            :options="decimalSeparatorOptions"
          />

          <div class="settings-view__preview">
            <span class="settings-view__preview-label">Preview:</span>
            <span class="settings-view__preview-value">
              {{ formatPreview }}
            </span>
          </div>
        </div>
      </BaseCard>

      <!-- Date & Time Settings -->
      <BaseCard class="settings-view__section">
        <template #header>
          <div class="settings-view__section-header">
            <i class="fas fa-calendar-alt"></i>
            <div>
              <h3 class="settings-view__section-title">Date & Time</h3>
              <p class="settings-view__section-description">
                Configure date format preferences
              </p>
            </div>
          </div>
        </template>

        <div class="settings-view__form">
          <BaseSelect
            v-model="settings.dateFormat"
            label="Date Format"
            :options="dateFormatOptions"
          />
          <BaseSelect
            v-model="settings.startOfWeek"
            label="Start of Week"
            :options="weekStartOptions"
          />
        </div>
      </BaseCard>

      <!-- Appearance Settings -->
      <BaseCard class="settings-view__section">
        <template #header>
          <div class="settings-view__section-header">
            <i class="fas fa-palette"></i>
            <div>
              <h3 class="settings-view__section-title">Appearance</h3>
              <p class="settings-view__section-description">
                Customize the look and feel
              </p>
            </div>
          </div>
        </template>

        <div class="settings-view__form">
          <BaseSelect
            v-model="settings.theme"
            label="Theme"
            :options="themeOptions"
          />
          <BaseSelect
            v-model="settings.sidebarCollapsed"
            label="Sidebar Default State"
            :options="sidebarOptions"
          />
        </div>
      </BaseCard>

      <!-- Notification Settings -->
      <BaseCard class="settings-view__section">
        <template #header>
          <div class="settings-view__section-header">
            <i class="fas fa-bell"></i>
            <div>
              <h3 class="settings-view__section-title">Notifications</h3>
              <p class="settings-view__section-description">
                Manage your notification preferences
              </p>
            </div>
          </div>
        </template>

        <div class="settings-view__toggles">
          <div class="settings-view__toggle">
            <div class="settings-view__toggle-info">
              <span class="settings-view__toggle-label">Budget Alerts</span>
              <span class="settings-view__toggle-description">
                Get notified when spending reaches budget threshold
              </span>
            </div>
            <label class="settings-view__switch">
              <input
                type="checkbox"
                v-model="settings.budgetAlerts"
              />
              <span class="settings-view__switch-slider"></span>
            </label>
          </div>

          <div class="settings-view__toggle">
            <div class="settings-view__toggle-info">
              <span class="settings-view__toggle-label">Recurring Reminders</span>
              <span class="settings-view__toggle-description">
                Remind about upcoming recurring transactions
              </span>
            </div>
            <label class="settings-view__switch">
              <input
                type="checkbox"
                v-model="settings.recurringReminders"
              />
              <span class="settings-view__switch-slider"></span>
            </label>
          </div>

          <div class="settings-view__toggle">
            <div class="settings-view__toggle-info">
              <span class="settings-view__toggle-label">Weekly Summary</span>
              <span class="settings-view__toggle-description">
                Receive a weekly summary of your finances
              </span>
            </div>
            <label class="settings-view__switch">
              <input
                type="checkbox"
                v-model="settings.weeklySummary"
              />
              <span class="settings-view__switch-slider"></span>
            </label>
          </div>
        </div>
      </BaseCard>

      <!-- Data Management -->
      <BaseCard class="settings-view__section">
        <template #header>
          <div class="settings-view__section-header">
            <i class="fas fa-database"></i>
            <div>
              <h3 class="settings-view__section-title">Data Management</h3>
              <p class="settings-view__section-description">
                Export or manage your data
              </p>
            </div>
          </div>
        </template>

        <div class="settings-view__actions-list">
          <button class="settings-view__action-btn" @click="exportData('csv')">
            <i class="fas fa-file-csv"></i>
            <div>
              <span>Export as CSV</span>
              <small>Download all transactions as CSV file</small>
            </div>
          </button>
          <button class="settings-view__action-btn" @click="exportData('json')">
            <i class="fas fa-file-code"></i>
            <div>
              <span>Export as JSON</span>
              <small>Download all data as JSON file</small>
            </div>
          </button>
          <button
            class="settings-view__action-btn settings-view__action-btn--danger"
            @click="confirmReset"
          >
            <i class="fas fa-exclamation-triangle"></i>
            <div>
              <span>Reset All Data</span>
              <small>Delete all transactions, categories, and accounts</small>
            </div>
          </button>
        </div>
      </BaseCard>
    </div>

    <!-- Save Button -->
    <div class="settings-view__footer">
      <BaseButton
        size="large"
        @click="saveSettings"
        :loading="saving"
        :disabled="!hasChanges"
      >
        <i class="fas fa-save"></i>
        Save Changes
      </BaseButton>
    </div>

    <!-- Reset Confirmation -->
    <ConfirmDialog
      v-model="showResetConfirm"
      title="Reset All Data"
      message="This will permanently delete all your transactions, categories, accounts, and budgets. This action cannot be undone."
      icon="fas fa-exclamation-triangle"
      type="danger"
      confirmText="Reset Everything"
      :loading="resetting"
      @confirm="handleReset"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue';
import { useSettingsStore } from '@/stores/settings';
import { useNotificationsStore } from '@/stores/notifications';

import BaseButton from '@/components/ui/BaseButton.vue';
import BaseCard from '@/components/ui/BaseCard.vue';
import BaseInput from '@/components/ui/BaseInput.vue';
import BaseSelect from '@/components/ui/BaseSelect.vue';
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue';

const settingsStore = useSettingsStore();
const notificationsStore = useNotificationsStore();

// State
const saving = ref(false);
const resetting = ref(false);
const showResetConfirm = ref(false);
const originalSettings = ref({});

const settings = reactive({
  userName: '',
  currency: 'IDR',
  currencyPosition: 'before',
  thousandsSeparator: '.',
  decimalSeparator: ',',
  dateFormat: 'dd/MM/yyyy',
  startOfWeek: 'monday',
  theme: 'light',
  sidebarCollapsed: false,
  budgetAlerts: true,
  recurringReminders: true,
  weeklySummary: false
});

// Options
const currencyOptions = [
  { value: 'IDR', label: 'Indonesian Rupiah (Rp)' },
  { value: 'USD', label: 'US Dollar ($)' },
  { value: 'EUR', label: 'Euro (€)' },
  { value: 'GBP', label: 'British Pound (£)' },
  { value: 'JPY', label: 'Japanese Yen (¥)' },
  { value: 'SGD', label: 'Singapore Dollar (S$)' },
  { value: 'MYR', label: 'Malaysian Ringgit (RM)' }
];

const currencyPositionOptions = [
  { value: 'before', label: 'Before amount (Rp 100.000)' },
  { value: 'after', label: 'After amount (100.000 Rp)' }
];

const thousandsSeparatorOptions = [
  { value: '.', label: 'Period (100.000)' },
  { value: ',', label: 'Comma (100,000)' },
  { value: ' ', label: 'Space (100 000)' }
];

const decimalSeparatorOptions = [
  { value: ',', label: 'Comma (100,50)' },
  { value: '.', label: 'Period (100.50)' }
];

const dateFormatOptions = [
  { value: 'dd/MM/yyyy', label: 'DD/MM/YYYY (31/12/2024)' },
  { value: 'MM/dd/yyyy', label: 'MM/DD/YYYY (12/31/2024)' },
  { value: 'yyyy-MM-dd', label: 'YYYY-MM-DD (2024-12-31)' },
  { value: 'dd MMM yyyy', label: 'DD MMM YYYY (31 Dec 2024)' }
];

const weekStartOptions = [
  { value: 'sunday', label: 'Sunday' },
  { value: 'monday', label: 'Monday' }
];

const themeOptions = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark (Coming Soon)', disabled: true }
];

const sidebarOptions = [
  { value: false, label: 'Expanded' },
  { value: true, label: 'Collapsed' }
];

// Computed
const hasChanges = computed(() => {
  return JSON.stringify(settings) !== JSON.stringify(originalSettings.value);
});

const formatPreview = computed(() => {
  const amount = 1234567.89;
  const symbols = {
    IDR: 'Rp',
    USD: '$',
    EUR: '€',
    GBP: '£',
    JPY: '¥',
    SGD: 'S$',
    MYR: 'RM'
  };

  const symbol = symbols[settings.currency] || settings.currency;
  const [whole, decimal] = amount.toFixed(2).split('.');
  const formatted = whole.replace(/\B(?=(\d{3})+(?!\d))/g, settings.thousandsSeparator);
  const withDecimal = settings.currency === 'JPY' ? formatted : `${formatted}${settings.decimalSeparator}${decimal}`;

  return settings.currencyPosition === 'before'
    ? `${symbol} ${withDecimal}`
    : `${withDecimal} ${symbol}`;
});

// Methods
const loadSettings = () => {
  const stored = settingsStore.settings;
  Object.keys(settings).forEach(key => {
    if (stored[key] !== undefined) {
      settings[key] = stored[key];
    }
  });
  originalSettings.value = { ...settings };
};

const saveSettings = async () => {
  saving.value = true;

  try {
    await settingsStore.updateSettings({ ...settings });
    originalSettings.value = { ...settings };
    notificationsStore.success('Settings saved successfully');
  } catch (error) {
    notificationsStore.error('Failed to save settings');
  } finally {
    saving.value = false;
  }
};

const exportData = async (format) => {
  try {
    notificationsStore.info(`Export as ${format.toUpperCase()} coming soon!`);
  } catch (error) {
    notificationsStore.error('Failed to export data');
  }
};

const confirmReset = () => {
  showResetConfirm.value = true;
};

const handleReset = async () => {
  resetting.value = true;

  try {
    // In production, this would call an API endpoint
    notificationsStore.success('All data has been reset');
    showResetConfirm.value = false;
  } catch (error) {
    notificationsStore.error('Failed to reset data');
  } finally {
    resetting.value = false;
  }
};

// Lifecycle
onMounted(() => {
  loadSettings();
});
</script>

<style lang="scss" scoped>
.settings-view {
  padding: $spacing-6;
  max-width: 800px;
  margin: 0 auto;

  &__header {
    margin-bottom: $spacing-6;
  }

  &__title {
    font-family: $font-heading;
    font-size: $font-size-2xl;
    font-weight: $font-weight-bold;
    color: $primary;
    margin: 0 0 $spacing-1;
  }

  &__subtitle {
    font-size: $font-size-base;
    color: $gray-500;
    margin: 0;
  }

  &__content {
    display: flex;
    flex-direction: column;
    gap: $spacing-6;
  }

  &__section {
    overflow: visible;
  }

  &__section-header {
    display: flex;
    align-items: flex-start;
    gap: $spacing-4;

    > i {
      width: 40px;
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: rgba($primary, 0.1);
      border-radius: $radius-lg;
      color: $primary;
      font-size: $font-size-lg;
    }
  }

  &__section-title {
    font-family: $font-heading;
    font-size: $font-size-lg;
    font-weight: $font-weight-semibold;
    color: $primary;
    margin: 0;
  }

  &__section-description {
    font-size: $font-size-sm;
    color: $gray-500;
    margin: $spacing-1 0 0;
  }

  &__form {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: $spacing-4;

    @media (max-width: 640px) {
      grid-template-columns: 1fr;
    }
  }

  &__preview {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    gap: $spacing-3;
    padding: $spacing-4;
    background-color: $gray-50;
    border-radius: $radius-lg;
    margin-top: $spacing-2;
  }

  &__preview-label {
    font-size: $font-size-sm;
    color: $gray-500;
  }

  &__preview-value {
    font-family: $font-heading;
    font-size: $font-size-xl;
    font-weight: $font-weight-bold;
    color: $primary;
  }

  &__toggles {
    display: flex;
    flex-direction: column;
    gap: $spacing-4;
  }

  &__toggle {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: $spacing-4;
    padding: $spacing-4;
    background-color: $gray-50;
    border-radius: $radius-lg;
  }

  &__toggle-info {
    flex: 1;
  }

  &__toggle-label {
    display: block;
    font-weight: $font-weight-medium;
    color: $gray-700;
    margin-bottom: $spacing-1;
  }

  &__toggle-description {
    font-size: $font-size-sm;
    color: $gray-500;
  }

  &__switch {
    position: relative;
    display: inline-block;
    width: 48px;
    height: 28px;

    input {
      opacity: 0;
      width: 0;
      height: 0;

      &:checked + .settings-view__switch-slider {
        background-color: $primary;

        &::before {
          transform: translateX(20px);
        }
      }

      &:focus + .settings-view__switch-slider {
        box-shadow: 0 0 0 3px rgba($primary, 0.2);
      }
    }
  }

  &__switch-slider {
    position: absolute;
    cursor: pointer;
    inset: 0;
    background-color: $gray-300;
    border-radius: $radius-full;
    transition: all $transition-fast;

    &::before {
      position: absolute;
      content: '';
      height: 22px;
      width: 22px;
      left: 3px;
      bottom: 3px;
      background-color: white;
      border-radius: $radius-full;
      transition: all $transition-fast;
      box-shadow: $shadow-sm;
    }
  }

  &__actions-list {
    display: flex;
    flex-direction: column;
    gap: $spacing-3;
  }

  &__action-btn {
    display: flex;
    align-items: center;
    gap: $spacing-4;
    width: 100%;
    padding: $spacing-4;
    background-color: $gray-50;
    border: 1px solid $gray-200;
    border-radius: $radius-lg;
    cursor: pointer;
    text-align: left;
    transition: all $transition-fast;

    &:hover {
      background-color: $gray-100;
      border-color: $gray-300;
    }

    > i {
      width: 40px;
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: white;
      border-radius: $radius-lg;
      color: $primary;
      font-size: $font-size-lg;
    }

    > div {
      flex: 1;

      span {
        display: block;
        font-weight: $font-weight-medium;
        color: $gray-700;
      }

      small {
        font-size: $font-size-sm;
        color: $gray-500;
      }
    }

    &--danger {
      border-color: rgba($danger, 0.3);

      &:hover {
        background-color: rgba($danger, 0.05);
        border-color: $danger;
      }

      > i {
        background-color: rgba($danger, 0.1);
        color: $danger;
      }

      span {
        color: $danger;
      }
    }
  }

  &__footer {
    margin-top: $spacing-8;
    padding-top: $spacing-6;
    border-top: 1px solid $gray-200;
    display: flex;
    justify-content: flex-end;
  }
}
</style>
