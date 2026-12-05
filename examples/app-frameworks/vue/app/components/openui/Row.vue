<script setup lang="ts">
import { RenderNode, type ComponentRenderProps } from "@openuidev/vue-lang";
import type { RowSchema } from "#shared/openui/library";

const p = defineProps<ComponentRenderProps<typeof RowSchema>>();
</script>

<template>
  <div data-openui="Row" class="flex min-w-0 flex-wrap items-stretch gap-3">
    <RenderNode :value="p.props.children" />
  </div>
</template>
