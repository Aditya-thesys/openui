<script setup lang="ts">
import { RenderNode, type ComponentRenderProps } from "@openuidev/vue-lang";
import { computed } from "vue";
import type { StackSchema } from "#shared/openui/library";

const p = defineProps<ComponentRenderProps<typeof StackSchema>>();
const gap = computed(() => ({ sm: "gap-2", md: "gap-4", lg: "gap-6" })[p.props.gap ?? "md"]);
</script>

<template>
  <div data-openui="Stack" class="flex min-w-0 flex-col" :class="gap">
    <RenderNode :value="p.props.children" />
  </div>
</template>
