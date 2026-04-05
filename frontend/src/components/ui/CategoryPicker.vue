<template>
  <div class="category-picker">
    <label v-if="label" :for="pickerId" class="category-picker__label">
      {{ label }}
      <span v-if="required" class="category-picker__required">*</span>
    </label>

    <div
      ref="triggerRef"
      class="category-picker__trigger"
      :class="triggerClasses"
      :tabindex="disabled ? -1 : 0"
      @click="toggleDropdown"
      @keydown.enter.prevent="toggleDropdown"
      @keydown.space.prevent="toggleDropdown"
      @keydown.escape="closeDropdown"
    >
      <div
        v-if="selectedCategory"
        class="category-picker__selected"
      >
        <div
          class="category-picker__icon"
          :style="{ backgroundColor: selectedCategory.color }"
        >
          <i :class="selectedCategory.icon"></i>
        </div>
        <span class="category-picker__name">{{ selectedCategory.name }}</span>
      </div>
      <span v-else class="category-picker__placeholder">{{ placeholder }}</span>

      <i class="fas fa-chevron-down category-picker__arrow"></i>
    </div>

    <Teleport to="body">
      <Transition name="dropdown">
        <div
          v-if="isOpen"
          ref="dropdownRef"
          class="category-picker__dropdown"
          :style="dropdownStyles"
        >
          <div v-if="showSearch" class="category-picker__search">
            <i class="fas fa-search"></i>
            <input
              ref="searchRef"
              v-model="searchQuery"
              type="text"
              placeholder="Search categories..."
              @keydown.escape="closeDropdown"
            />
          </div>

          <div class="category-picker__list">
            <template v-if="groupByType">
              <div v-if="incomeCategories.length" class="category-picker__group">
                <div class="category-picker__group-header">
                  <i class="fas fa-arrow-down"></i>
                  Income
                </div>
                <button
                  v-for="category in incomeCategories"
                  :key="category.id"
                  type="button"
                  class="category-picker__option"
                  :class="{ 'category-picker__option--selected': modelValue === category.id }"
                  @click="selectCategory(category)"
                >
                  <div
                    class="category-picker__option-icon"
                    :style="{ backgroundColor: category.color }"
                  >
                    <i :class="category.icon"></i>
                  </div>
                  <span class="category-picker__option-name">{{ category.name }}</span>
                  <i v-if="modelValue === category.id" class="fas fa-check category-picker__check"></i>
                </button>
              </div>

              <div v-if="expenseCategories.length" class="category-picker__group">
                <div class="category-picker__group-header">
                  <i class="fas fa-arrow-up"></i>
                  Expense
                </div>
                <button
                  v-for="category in expenseCategories"
                  :key="category.id"
                  type="button"
                  class="category-picker__option"
                  :class="{ 'category-picker__option--selected': modelValue === category.id }"
                  @click="selectCategory(category)"
                >
                  <div
                    class="category-picker__option-icon"
                    :style="{ backgroundColor: category.color }"
                  >
                    <i :class="category.icon"></i>
                  </div>
                  <span class="category-picker__option-name">{{ category.name }}</span>
                  <i v-if="modelValue === category.id" class="fas fa-check category-picker__check"></i>
                </button>
              </div>
            </template>

            <template v-else>
              <button
                v-for="category in filteredCategories"
                :key="category.id"
                type="button"
                class="category-picker__option"
                :class="{ 'category-picker__option--selected': modelValue === category.id }"
                @click="selectCategory(category)"
              >
                <div
                  class="category-picker__option-icon"
                  :style="{ backgroundColor: category.color }"
                >
                  <i :class="category.icon"></i>
                </div>
                <span class="category-picker__option-name">{{ category.name }}</span>
                <i v-if="modelValue === category.id" class="fas fa-check category-picker__check"></i>
              </button>
            </template>

            <div v-if="filteredCategories.length === 0" class="category-picker__empty">
              No categories found
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <p v-if="error" class="category-picker__error">
      <i class="fas fa-exclamation-circle"></i>
      {{ error }}
    </p>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue';

const props = defineProps({
  modelValue: {
    type: String,
    default: ''
  },
  categories: {
    type: Array,
    required: true
  },
  label: {
    type: String,
    default: ''
  },
  placeholder: {
    type: String,
    default: 'Select a category'
  },
  type: {
    type: String,
    default: '', // '' = all, 'income', 'expense'
    validator: (value) => ['', 'income', 'expense'].includes(value)
  },
  groupByType: {
    type: Boolean,
    default: true
  },
  showSearch: {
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

const triggerRef = ref(null);
const dropdownRef = ref(null);
const searchRef = ref(null);
const isOpen = ref(false);
const searchQuery = ref('');
const dropdownStyles = ref({});

const pickerId = computed(() =>
  `category-picker-${Math.random().toString(36).substr(2, 9)}`
);

const filteredCategories = computed(() => {
  let filtered = props.categories;

  if (props.type) {
    filtered = filtered.filter(c => c.type === props.type);
  }

  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase();
    filtered = filtered.filter(c => c.name.toLowerCase().includes(query));
  }

  return filtered;
});

const incomeCategories = computed(() =>
  filteredCategories.value.filter(c => c.type === 'income')
);

const expenseCategories = computed(() =>
  filteredCategories.value.filter(c => c.type === 'expense')
);

const selectedCategory = computed(() =>
  props.categories.find(c => c.id === props.modelValue)
);

const triggerClasses = computed(() => ({
  'category-picker__trigger--open': isOpen.value,
  'category-picker__trigger--disabled': props.disabled,
  'category-picker__trigger--error': !!props.error,
  'category-picker__trigger--has-value': !!selectedCategory.value
}));

const updateDropdownPosition = () => {
  if (!triggerRef.value) return;

  const rect = triggerRef.value.getBoundingClientRect();
  const spaceBelow = window.innerHeight - rect.bottom;
  const dropdownHeight = 300;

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

const openDropdown = async () => {
  isOpen.value = true;
  updateDropdownPosition();

  await nextTick();

  if (props.showSearch && searchRef.value) {
    searchRef.value.focus();
  }
};

const closeDropdown = () => {
  isOpen.value = false;
  searchQuery.value = '';
};

const selectCategory = (category) => {
  emit('update:modelValue', category.id);
  emit('change', category);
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
.category-picker {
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
    width: 28px;
    height: 28px;
    border-radius: $radius-md;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-size: $font-size-xs;
  }

  &__name {
    font-size: $font-size-base;
    color: $gray-800;
  }

  &__placeholder {
    color: $gray-400;
  }

  &__arrow {
    color: $gray-400;
    transition: transform $transition-fast;

    .category-picker__trigger--open & {
      transform: rotate(180deg);
    }
  }

  &__dropdown {
    background-color: white;
    border: 1px solid $gray-200;
    border-radius: $radius-lg;
    box-shadow: $shadow-lg;
    max-height: 300px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  &__search {
    display: flex;
    align-items: center;
    gap: $spacing-2;
    padding: $spacing-3 $spacing-4;
    border-bottom: 1px solid $gray-100;

    i {
      color: $gray-400;
    }

    input {
      flex: 1;
      border: none;
      outline: none;
      font-size: $font-size-sm;
      color: $gray-800;

      &::placeholder {
        color: $gray-400;
      }
    }
  }

  &__list {
    overflow-y: auto;
    padding: $spacing-2;
  }

  &__group {
    &:not(:last-child) {
      margin-bottom: $spacing-2;
      padding-bottom: $spacing-2;
      border-bottom: 1px solid $gray-100;
    }
  }

  &__group-header {
    display: flex;
    align-items: center;
    gap: $spacing-2;
    padding: $spacing-2 $spacing-3;
    font-size: $font-size-xs;
    font-weight: $font-weight-semibold;
    color: $gray-500;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  &__option {
    display: flex;
    align-items: center;
    gap: $spacing-3;
    width: 100%;
    padding: $spacing-2 $spacing-3;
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
    width: 32px;
    height: 32px;
    border-radius: $radius-md;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-size: $font-size-sm;
    flex-shrink: 0;
  }

  &__option-name {
    flex: 1;
    text-align: left;
    font-size: $font-size-sm;
    color: $gray-700;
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
