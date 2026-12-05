<script setup lang="ts">
import { CircleAlert, CircleCheck, Info, TriangleAlert } from "@lucide/vue";
import type { ComponentRenderProps } from "@openuidev/vue-lang";
import { computed } from "vue";
import type { CalloutSchema } from "#shared/openui/library";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { renderInlineMarkdown } from "@/lib/markdown";

const p = defineProps<ComponentRenderProps<typeof CalloutSchema>>();

const styles = {
  info: { icon: Info, class: "border-info/30 bg-info/5 text-info" },
  success: { icon: CircleCheck, class: "border-success/30 bg-success/5 text-success" },
  warning: { icon: TriangleAlert, class: "border-warning/40 bg-warning/10 text-warning" },
  error: { icon: CircleAlert, class: "border-destructive/30 bg-destructive/5 text-destructive" },
};
const style = computed(() => styles[p.props.variant] ?? styles.info);
const description = computed(() => renderInlineMarkdown(p.props.description ?? ""));
</script>

<template>
  <Alert
    data-openui="Callout"
    :role="p.props.variant === 'error' ? 'alert' : 'status'"
    :class="style.class"
  >
    <component :is="style.icon" aria-hidden="true" />
    <AlertTitle class="font-semibold">{{ p.props.title }}</AlertTitle>
    <AlertDescription v-if="p.props.description" class="text-foreground/80">
      <!-- eslint-disable-next-line vue/no-v-html -- sanitized in renderInlineMarkdown -->
      <span class="prose-chat" v-html="description" />
    </AlertDescription>
  </Alert>
</template>
