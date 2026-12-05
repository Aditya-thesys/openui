<script setup lang="ts">
import { Minus, TrendingDown, TrendingUp } from "@lucide/vue";
import type { ComponentRenderProps } from "@openuidev/vue-lang";
import { computed } from "vue";
import type { StatSchema } from "./Stat.schema";

const p = defineProps<ComponentRenderProps<typeof StatSchema>>();

const trends = {
  up: { icon: TrendingUp, class: "text-success", label: "up" },
  down: { icon: TrendingDown, class: "text-danger", label: "down" },
  neutral: { icon: Minus, class: "text-muted-foreground", label: "unchanged" },
};
const trend = computed(() => trends[p.props.trend ?? "neutral"] ?? trends.neutral);
</script>

<template>
  <div
    data-openui="Stat"
    class="bg-muted flex min-w-0 flex-1 basis-36 flex-col gap-1 rounded-xl border p-3"
  >
    <span class="text-muted-foreground line-clamp-2 text-sm">
      {{ p.props.label }}
    </span>
    <span class="truncate text-2xl font-semibold tabular-nums">{{ p.props.value }}</span>
    <span
      v-if="p.props.change"
      class="inline-flex w-fit items-center gap-1 text-sm"
      :class="trend.class"
    >
      <component :is="trend.icon" class="size-3.5" aria-hidden="true" />
      <span class="sr-only">Trend {{ trend.label }}:</span>
      {{ p.props.change }}
    </span>
  </div>
</template>
