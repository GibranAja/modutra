<template>
  <div class="trend-chart">
    <canvas ref="chartRef"></canvas>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onBeforeUnmount, computed } from 'vue';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  BarController,
  LineController,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  BarController,
  LineController,
  Title,
  Tooltip,
  Legend,
  Filler
);

const props = defineProps({
  labels: {
    type: Array,
    required: true
  },
  datasets: {
    type: Array,
    required: true
    // Expected format: [{ label: string, data: number[], color: string, type?: 'line' | 'bar' }]
  },
  type: {
    type: String,
    default: 'line',
    validator: (value) => ['line', 'bar'].includes(value)
  },
  showLegend: {
    type: Boolean,
    default: true
  },
  stacked: {
    type: Boolean,
    default: false
  },
  fill: {
    type: Boolean,
    default: true
  },
  currency: {
    type: String,
    default: 'Rp'
  },
  aspectRatio: {
    type: Number,
    default: 2
  }
});

const chartRef = ref(null);
let chartInstance = null;

const chartData = computed(() => ({
  labels: props.labels,
  datasets: props.datasets.map((dataset, index) => ({
    label: dataset.label,
    data: dataset.data,
    borderColor: dataset.color,
    backgroundColor: props.type === 'line' && props.fill
      ? `${dataset.color}20`
      : dataset.color,
    fill: props.type === 'line' ? props.fill : undefined,
    tension: 0.4,
    pointRadius: props.type === 'line' ? 4 : 0,
    pointHoverRadius: props.type === 'line' ? 6 : 0,
    pointBackgroundColor: dataset.color,
    pointBorderColor: '#ffffff',
    pointBorderWidth: 2,
    borderWidth: props.type === 'line' ? 3 : 0,
    borderRadius: props.type === 'bar' ? 6 : 0,
    order: index
  }))
}));

const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: true,
  aspectRatio: props.aspectRatio,
  interaction: {
    mode: 'index',
    intersect: false
  },
  scales: {
    x: {
      stacked: props.stacked,
      grid: {
        display: false
      },
      ticks: {
        font: {
          family: "'Montserrat', sans-serif",
          size: 11
        },
        color: '#6b7280'
      }
    },
    y: {
      stacked: props.stacked,
      beginAtZero: true,
      grid: {
        color: '#f3f4f6',
        drawBorder: false
      },
      ticks: {
        font: {
          family: "'Montserrat', sans-serif",
          size: 11
        },
        color: '#6b7280',
        callback: (value) => {
          if (value >= 1000000) {
            return `${(value / 1000000).toFixed(1)}M`;
          }
          if (value >= 1000) {
            return `${(value / 1000).toFixed(0)}K`;
          }
          return value;
        }
      }
    }
  },
  plugins: {
    legend: {
      display: props.showLegend,
      position: 'top',
      align: 'end',
      labels: {
        padding: 20,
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
          return ` ${context.dataset.label}: ${props.currency} ${value.toLocaleString('id-ID')}`;
        }
      }
    }
  },
  animation: {
    duration: 800,
    easing: 'easeOutQuart'
  }
}));

const createChart = () => {
  if (!chartRef.value) return;

  const ctx = chartRef.value.getContext('2d');

  chartInstance = new ChartJS(ctx, {
    type: props.type,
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

watch([() => props.labels, () => props.datasets], updateChart, { deep: true });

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
.trend-chart {
  width: 100%;
  position: relative;

  canvas {
    width: 100% !important;
    height: auto !important;
  }
}
</style>
