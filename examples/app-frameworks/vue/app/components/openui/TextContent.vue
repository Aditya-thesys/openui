<script setup lang="ts">
import type { ComponentRenderProps } from "@openuidev/vue-lang";
import { computed } from "vue";
import type { TextContentSchema } from "#shared/openui/library";
import { renderMarkdown } from "@/lib/markdown";

const p = defineProps<ComponentRenderProps<typeof TextContentSchema>>();
const html = computed(() => renderMarkdown(p.props.text ?? ""));
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -- sanitized in renderMarkdown -->
  <div data-openui="TextContent" class="prose-chat" v-html="html" />
</template>
