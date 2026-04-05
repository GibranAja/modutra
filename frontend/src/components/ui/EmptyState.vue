<template>
  <div class="empty-state" :class="sizeClass">
    <div class="empty-state__illustration">
      <i :class="icon" class="empty-state__icon"></i>
    </div>

    <h3 class="empty-state__title">{{ title }}</h3>

    <p v-if="description" class="empty-state__description">
      {{ description }}
    </p>

    <div v-if="$slots.default" class="empty-state__action">
      <slot></slot>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  title: {
    type: String,
    default: 'No data found'
  },
  description: {
    type: String,
    default: ''
  },
  icon: {
    type: String,
    default: 'fas fa-inbox'
  },
  size: {
    type: String,
    default: 'medium',
    validator: (value) => ['small', 'medium', 'large'].includes(value)
  }
});

const sizeClass = computed(() => `empty-state--${props.size}`);
</script>

<style lang="scss" scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: $spacing-8;

  &--small {
    padding: $spacing-6;

    .empty-state__illustration {
      width: 64px;
      height: 64px;
      margin-bottom: $spacing-3;
    }

    .empty-state__icon {
      font-size: $font-size-xl;
    }

    .empty-state__title {
      font-size: $font-size-base;
    }

    .empty-state__description {
      font-size: $font-size-xs;
    }
  }

  &--medium {
    .empty-state__illustration {
      width: 96px;
      height: 96px;
      margin-bottom: $spacing-4;
    }

    .empty-state__icon {
      font-size: $font-size-3xl;
    }

    .empty-state__title {
      font-size: $font-size-lg;
    }

    .empty-state__description {
      font-size: $font-size-sm;
    }
  }

  &--large {
    padding: $spacing-12;

    .empty-state__illustration {
      width: 128px;
      height: 128px;
      margin-bottom: $spacing-6;
    }

    .empty-state__icon {
      font-size: 3rem;
    }

    .empty-state__title {
      font-size: $font-size-xl;
    }

    .empty-state__description {
      font-size: $font-size-base;
      max-width: 400px;
    }
  }

  &__illustration {
    background: linear-gradient(135deg, rgba($primary, 0.05) 0%, rgba($accent, 0.1) 100%);
    border-radius: $radius-full;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  &__icon {
    color: $gray-400;
  }

  &__title {
    font-family: $font-heading;
    font-weight: $font-weight-semibold;
    color: $gray-700;
    margin: 0 0 $spacing-2;
  }

  &__description {
    color: $gray-500;
    margin: 0;
    line-height: $line-height-relaxed;
  }

  &__action {
    margin-top: $spacing-5;
  }
}
</style>
