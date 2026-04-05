<template>
  <div class="spending-chart">
    <canvas ref="chartRef"></canvas>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onBeforeUnmount, computed } from 'vue';
import {
  Chart as ChartJS,
  ArcElement,
  DoughnutController,
  Tooltip,
  Legend
} from 'chart.js';

ChartJS.register(ArcElement, DoughnutController, Tooltip, Legend);

const props = defineProps({
  data: {
    type: Array,
    required: true
    // Expected format: [{ name: string, value: number, color: string }]
  },
  showLegend: {
    type: Boolean,
    default: true
  },
  legendPosition: {
    type: String,
    default: 'right',
    validator: (value) => ['top', 'right', 'bottom', 'left'].includes(value)
  },
  cutout: {
    type: String,
    default: '70%'
  },
  currency: {
    type: String,
    default: 'Rp'
  }
});

const chartRef = ref(null);
let chartInstance = null;

const chartData = computed(() => ({
  labels: props.data.map(item => item.name),
  datasets: [{
    data: props.data.map(item => item.value),
    backgroundColor: props.data.map(item => item.color),
    borderWidth: 2,
    borderColor: '#ffffff',
    hoverBorderWidth: 3,
    hoverOffset: 8
  }]
}));

const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: true,
  cutout: props.cutout,
  plugins: {
    legend: {
      display: props.showLegend,
      position: props.legendPosition,
      labels: {
        padding: 16,
        usePointStyle: true,
        pointStyle: 'circle',
        font: {
          family: "'Montserrat', sans-serif",
          size: 12,
          weight: '500'
        },
        color: '#374151'
      }
    },
    tooltip: {
      backgroundColor: '#1f2937',
      titleFont: {
        family: "'Bitter', serif",
        size: 14,
        weight: '600'
      },
      bodyFont: {
        family: "'Montserrat', sans-serif",
        size: 13
      },
      padding: 12,
      cornerRadius: 8,
      callbacks: {
        label: (context) => {
          const value = context.raw;
          const total = context.dataset.data.reduce((a, b) => a + b, 0);
          const percentage = ((value / total) * 100).toFixed(1);
          return ` ${props.currency} ${value.toLocaleString('id-ID')} (${percentage}%)`;
        }
      }
    }
  },
  animation: {
    animateRotate: true,
    animateScale: true,
    duration: 800,
    easing: 'easeOutQuart'
  }
}));

const createChart = () => {
  if (!chartRef.value) return;

  const ctx = chartRef.value.getContext('2d');

  chartInstance = new ChartJS(ctx, {
    type: 'doughnut',
    data: chartData.value,
    options: chartOptions.value
  });
};

const updateChart = () => {
  if (chartInstance) {
    chartInstance.data = chartData.value;
    chartInstance.options = chartOptions.value;
    chartInstance.update('active');
  }
};

watch(() => props.data, updateChart, { deep: true });

onMounted(() => {
  createChart();
});

onBeforeUnmount(() => {
  if (chartInstance) {
    chartInstance.destroy();
  }
});
</script>

<style lang="scss" scoped>
.spending-chart {
  width: 100%;
  max-width: 400px;
  margin: 0 auto;
  position: relative;

  canvas {
    width: 100% !important;
    height: auto !important;
  }
}
</style>
