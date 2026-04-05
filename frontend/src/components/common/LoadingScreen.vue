<template>
  <div class="loading-screen">
    <div class="loading-screen__content">
      <div class="loading-screen__logo">
        <div class="loading-screen__icon">
          <i class="fas fa-chart-line"></i>
        </div>
        <h1 class="loading-screen__title">Modutra</h1>
      </div>
      <div class="loading-screen__spinner">
        <div class="spinner"></div>
      </div>
      <p class="loading-screen__text">Loading your finances...</p>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.loading-screen {
  position: fixed;
  inset: 0;
  background-color: $primary;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;

  &__content {
    text-align: center;
    animation: fadeIn 0.5s ease-out;
  }

  &__logo {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: $spacing-4;
    margin-bottom: $spacing-8;
  }

  &__icon {
    width: 80px;
    height: 80px;
    background-color: $accent;
    border-radius: $radius-xl;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: $font-size-4xl;
    color: white;
    animation: pulse 2s ease-in-out infinite;
  }

  &__title {
    font-family: $font-heading;
    font-size: $font-size-3xl;
    font-weight: $font-weight-bold;
    color: white;
    margin: 0;
  }

  &__spinner {
    margin-bottom: $spacing-4;
  }

  &__text {
    color: rgba(white, 0.7);
    font-size: $font-size-sm;
  }
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(white, 0.2);
  border-top-color: $accent;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin: 0 auto;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(-20px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
