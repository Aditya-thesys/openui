<script setup lang="ts">
import type { ComponentRenderProps } from "@openuidev/vue-lang";
import {
  Chart as ChartJS,
  registerables,
  type ChartConfiguration,
  type ChartDataset,
} from "chart.js";
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import type { ChartSchema } from "./Chart.schema";

ChartJS.register(...registerables);

const p = defineProps<ComponentRenderProps<typeof ChartSchema>>();
const canvas = ref<HTMLCanvasElement>();
let chart: ChartJS | null = null;
let observer: MutationObserver | null = null;

/** Resolve a CSS color (oklch, var(), ...) to rgba() through a 1x1 canvas, which Chart.js can blend. */
function cssColor(expression: string, alpha = 1): string {
  const probe = document.createElement("canvas").getContext("2d");
  const el = document.createElement("span");
  el.style.color = expression;
  document.body.appendChild(el);
  const resolved = getComputedStyle(el).color;
  el.remove();
  if (!probe) return resolved;
  probe.fillStyle = resolved;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
  // Keep the color's own transparency (dark-theme borders are translucent white).
  return `rgba(${r}, ${g}, ${b}, ${((a ?? 255) / 255) * alpha})`;
}

const palette = (alpha = 1) =>
  [1, 2, 3, 4, 5].map((i) => cssColor(`var(--chart-${i})`, alpha));

const data = computed(() => {
  const labels = (p.props.labels ?? []).map(String);
  const series = (p.props.series ?? []).filter((s) => s && Array.isArray(s.values));
  return { labels, series };
});

function buildConfig(): ChartConfiguration {
  const type = p.props.type ?? "bar";
  const solid = palette();
  const soft = palette(0.18);
  const card = cssColor("var(--card)");
  const muted = cssColor("var(--muted-foreground)");
  const grid = cssColor("var(--input)");
  const font = { size: 12, family: getComputedStyle(document.body).fontFamily };
  const { labels, series } = data.value;

  const datasets: ChartDataset[] = series.map((s, i) => {
    const color = solid[i % solid.length]!;
    if (type === "pie") {
      return {
        label: s.name,
        data: s.values,
        backgroundColor: labels.map((_, j) => solid[j % solid.length]!),
        borderColor: card,
        borderWidth: 2,
      };
    }
    if (type === "bar") {
      return {
        label: s.name,
        data: s.values,
        backgroundColor: color,
        borderRadius: 4,
        maxBarThickness: 16,
      };
    }
    return {
      label: s.name,
      data: s.values,
      borderColor: color,
      backgroundColor: type === "area" ? soft[i % soft.length]! : color,
      fill: type === "area",
      tension: 0.35,
      pointRadius: 2,
      pointHoverRadius: 4,
      borderWidth: 2,
    };
  });

  const axes =
    type === "pie"
      ? {}
      : {
          x: { grid: { display: false }, ticks: { color: muted, font }, border: { color: grid } },
          y: {
            beginAtZero: true,
            grid: { color: grid },
            ticks: { color: muted, font },
            border: { display: false, dash: [4, 4] },
          },
        };

  return {
    type: type === "area" ? "line" : type,
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 250 },
      interaction: { mode: type === "pie" ? "nearest" : "index", intersect: type === "pie" },
      plugins: {
        legend: {
          position: "bottom",
          labels: { color: muted, font, boxWidth: 10, boxHeight: 10, usePointStyle: true, pointStyle: "rectRounded" },
        },
        tooltip: {
          backgroundColor: cssColor("var(--popover)"),
          titleColor: cssColor("var(--popover-foreground)"),
          bodyColor: cssColor("var(--popover-foreground)"),
          borderColor: grid,
          borderWidth: 1,
          padding: 10,
          boxPadding: 4,
        },
      },
      scales: axes,
    },
  } as ChartConfiguration;
}

function render() {
  if (!canvas.value) return;
  chart?.destroy();
  chart = new ChartJS(canvas.value, buildConfig());
}

onMounted(() => {
  render();
  // Re-theme when the light/dark class on <html> changes.
  observer = new MutationObserver(render);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
});

// While the answer streams, labels and values arrive a few at a time: update in place.
watch(
  () => [p.props.type, data.value],
  ([type], [previousType]) => {
    if (!chart || type !== previousType) return render();
    const next = buildConfig();
    chart.data = next.data;
    chart.options = next.options ?? {};
    chart.update();
  },
  { deep: true },
);

onBeforeUnmount(() => {
  observer?.disconnect();
  chart?.destroy();
  chart = null;
});

const summary = computed(() => {
  const { labels, series } = data.value;
  return `${p.props.title ?? "Chart"}: ${series
    .map((s) => `${s.name}: ${labels.map((l, i) => `${l} ${s.values[i] ?? ""}`).join(", ")}`)
    .join("; ")}`;
});
</script>

<template>
  <figure data-openui="Chart" class="flex min-w-0 flex-col gap-2">
    <figcaption v-if="p.props.title" class="text-base font-semibold">{{ p.props.title }}</figcaption>
    <div class="relative h-72 w-full">
      <canvas ref="canvas" role="img" :aria-label="summary" />
    </div>
  </figure>
</template>
