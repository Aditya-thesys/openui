<script setup lang="ts">
import type { ComponentRenderProps } from "@openuidev/vue-lang";
import type { RowProps } from "#shared/openui/library";
import { NodeView } from "./NodeView";

const p = defineProps<ComponentRenderProps<RowProps>>();
</script>

<template>
  <div data-openui="Row" class="flex min-w-0 flex-wrap items-stretch gap-3">
    <NodeView :node="p.renderNode(p.props.children)" />
  </div>
</template>
