<template>
  <div class="not-found-view">
    <div class="not-found-view__content">
      <div class="not-found-view__icon">
        <i class="fas fa-map-signs"></i>
      </div>
      <h1 class="not-found-view__title">404</h1>
      <h2 class="not-found-view__subtitle">Page Not Found</h2>
      <p class="not-found-view__description">
        The page you're looking for doesn't exist or has been moved.
      </p>
      <div class="not-found-view__actions">
        <BaseButton @click="goHome">
          <i class="fas fa-home"></i>
          Go to Dashboard
        </BaseButton>
        <BaseButton variant="secondary" @click="goBack">
          <i class="fas fa-arrow-left"></i>
          Go Back
        </BaseButton>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router';
import BaseButton from '@/components/ui/BaseButton.vue';

const router = useRouter();

const goHome = () => {
  router.push('/');
};

const goBack = () => {
  router.back();
};
</script>

<style lang="scss" scoped>
.not-found-view {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: $spacing-6;
  background-color: $ivory-white;

  &__content {
    text-align: center;
    max-width: 400px;
  }

  &__icon {
    width: 120px;
    height: 120px;
    background: linear-gradient(135deg, rgba($primary, 0.1) 0%, rgba($accent, 0.15) 100%);
    border-radius: $radius-full;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 auto $spacing-6;

    i {
      font-size: 3rem;
      color: $accent;
    }
  }

  &__title {
    font-family: $font-heading;
    font-size: 5rem;
    font-weight: $font-weight-bold;
    color: $primary;
    margin: 0;
    line-height: 1;
  }

  &__subtitle {
    font-family: $font-heading;
    font-size: $font-size-2xl;
    font-weight: $font-weight-semibold;
    color: $gray-700;
    margin: $spacing-2 0 $spacing-4;
  }

  &__description {
    font-size: $font-size-base;
    color: $gray-500;
    margin: 0 0 $spacing-8;
    line-height: $line-height-relaxed;
  }

  &__actions {
    display: flex;
    flex-direction: column;
    gap: $spacing-3;

    @media (min-width: 400px) {
      flex-direction: row;
      justify-content: center;
    }
  }
}
</style>
