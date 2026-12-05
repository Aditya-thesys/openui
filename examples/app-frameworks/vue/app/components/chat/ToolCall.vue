<script setup lang="ts">
import { ChevronRight, CircleX, LoaderCircle, Wrench } from "@lucide/vue";
import { getToolOrDynamicToolName, type DynamicToolUIPart, type ToolUIPart } from "ai";
import { computed, ref } from "vue";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

// The AI SDK updates a tool part in place: `state` is passed on its own so the row re-renders.
const props = defineProps<{ part: ToolUIPart | DynamicToolUIPart; state: ToolUIPart["state"] }>();
const open = ref(false);

const name = computed(() => getToolOrDynamicToolName(props.part));
const status = computed(() =>
  props.state === "output-available"
    ? "done"
    : props.state === "output-error" || props.state === "output-denied"
      ? "error"
      : "running",
);
const label = computed(() =>
  status.value === "running"
    ? `Running ${name.value}`
    : status.value === "done"
      ? `Used ${name.value}`
      : `${name.value} failed`,
);
const json = (value: unknown) => JSON.stringify(value ?? null, null, 2);
</script>

<template>
  <Collapsible v-model:open="open" class="text-sm" data-role="tool-call">
    <CollapsibleTrigger
      class="text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex max-w-full items-center gap-2 rounded-md py-0.5 text-left transition-colors outline-none focus-visible:ring-2"
    >
      <LoaderCircle v-if="status === 'running'" class="size-4 shrink-0 animate-spin" aria-hidden="true" />
      <CircleX v-else-if="status === 'error'" class="text-danger size-4 shrink-0" aria-hidden="true" />
      <Wrench v-else class="size-4 shrink-0" aria-hidden="true" />
      <span class="truncate">{{ label }}</span>
      <ChevronRight
        class="size-3.5 shrink-0 transition-transform"
        :class="open ? 'rotate-90' : ''"
        aria-hidden="true"
      />
    </CollapsibleTrigger>
    <CollapsibleContent>
      <div class="bg-muted mt-2 grid gap-3 rounded-xl p-3">
        <div class="font-mono text-xs">{{ name }}</div>
        <div>
          <div class="text-muted-foreground mb-1 text-xs">Input</div>
          <pre class="max-h-48 overflow-auto text-xs">{{ json(part.input) }}</pre>
        </div>
        <div v-if="state === 'output-available'">
          <div class="text-muted-foreground mb-1 text-xs">Output</div>
          <pre class="max-h-48 overflow-auto text-xs">{{ json(part.output) }}</pre>
        </div>
        <div v-else-if="state === 'output-error'">
          <div class="text-muted-foreground mb-1 text-xs">Error</div>
          <pre class="text-danger overflow-auto text-xs whitespace-pre-wrap">{{ part.errorText }}</pre>
        </div>
      </div>
    </CollapsibleContent>
  </Collapsible>
</template>
