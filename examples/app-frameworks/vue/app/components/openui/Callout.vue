<script setup lang="ts">
import { CircleAlert, CircleCheck, Info, TriangleAlert } from "@lucide/vue";
import type { ComponentRenderProps } from "@openuidev/vue-lang";
import { computed } from "vue";
import type { CalloutSchema } from "./Callout.schema";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { renderInlineMarkdown } from "@/lib/markdown";

const p = defineProps<ComponentRenderProps<typeof CalloutSchema>>();

const styles = {
  info: { icon: Info, class: "border-info/20 bg-info/6 text-info" },
  success: { icon: CircleCheck, class: "border-success/20 bg-success/6 text-success" },
  warning: { icon: TriangleAlert, class: "border-warning/25 bg-warning/8 text-warning" },
  error: { icon: CircleAlert, class: "border-destructive/20 bg-destructive/6 text-danger" },
};
const style = computed(() => styles[p.props.variant] ?? styles.info);
const description = computed(() => renderInlineMarkdown(p.props.description ?? ""));
</script>

<template>
  <Alert
    data-openui="Callout"
    :role="p.props.variant === 'error' ? 'alert' : 'status'"
    :class="['rounded-xl text-base', style.class]"
  >
    <component :is="style.icon" aria-hidden="true" />
    <AlertTitle class="font-semibold">{{ p.props.title }}</AlertTitle>
    <AlertDescription v-if="p.props.description" class="text-foreground/80">
      <!-- eslint-disable-next-line vue/no-v-html -- sanitized in renderInlineMarkdown -->
      <span class="prose-chat" v-html="description" />
    </AlertDescription>
  </Alert>
</template>
