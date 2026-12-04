<script setup lang="ts">
import type { ComponentRenderProps } from "@openuidev/vue-lang";
import { computed } from "vue";
import type { StackProps } from "#shared/openui/library";
import { NodeView } from "./NodeView";

const p = defineProps<ComponentRenderProps<StackProps>>();
const gap = computed(() => ({ sm: "gap-2", md: "gap-4", lg: "gap-6" })[p.props.gap ?? "md"]);
</script>

<template>
  <div data-openui="Stack" class="flex min-w-0 flex-col" :class="gap">
    <NodeView :node="p.renderNode(p.props.children)" />
  </div>
</template>
