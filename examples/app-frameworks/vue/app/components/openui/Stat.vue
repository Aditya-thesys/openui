<script setup lang="ts">
import { Minus, TrendingDown, TrendingUp } from "@lucide/vue";
import type { ComponentRenderProps } from "@openuidev/vue-lang";
import { computed } from "vue";
import type { StatSchema } from "#shared/openui/library";

const p = defineProps<ComponentRenderProps<typeof StatSchema>>();

const trends = {
  up: { icon: TrendingUp, class: "bg-success/10 text-success", label: "up" },
  down: { icon: TrendingDown, class: "bg-destructive/10 text-destructive", label: "down" },
  neutral: { icon: Minus, class: "bg-muted text-muted-foreground", label: "unchanged" },
};
const trend = computed(() => trends[p.props.trend ?? "neutral"] ?? trends.neutral);
</script>

<template>
  <div
    data-openui="Stat"
    class="bg-card text-card-foreground flex min-w-0 flex-1 basis-36 flex-col gap-1 rounded-xl border p-4 shadow-sm"
  >
    <span class="text-muted-foreground line-clamp-2 text-xs font-medium tracking-wide uppercase">
      {{ p.props.label }}
    </span>
    <span class="truncate text-2xl font-semibold tabular-nums">{{ p.props.value }}</span>
    <span
      v-if="p.props.change"
      class="inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium"
      :class="trend.class"
    >
      <component :is="trend.icon" class="size-3.5" aria-hidden="true" />
      <span class="sr-only">Trend {{ trend.label }}:</span>
      {{ p.props.change }}
    </span>
  </div>
</template>
