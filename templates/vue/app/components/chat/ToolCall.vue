<script setup lang="ts">
import { Check, ChevronRight, CircleX, LoaderCircle, Wrench } from "@lucide/vue";
import { getToolOrDynamicToolName, type DynamicToolUIPart, type ToolUIPart } from "ai";
import { computed, ref } from "vue";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

const props = defineProps<{ part: ToolUIPart | DynamicToolUIPart }>();
const open = ref(false);

const name = computed(() => getToolOrDynamicToolName(props.part));
const status = computed(() =>
  props.part.state === "output-available"
    ? "done"
    : props.part.state === "output-error" || props.part.state === "output-denied"
      ? "error"
      : "running",
);
const json = (value: unknown) => JSON.stringify(value ?? null, null, 2);
</script>

<template>
  <Collapsible v-model:open="open" class="bg-card rounded-lg border text-sm" data-role="tool-call">
    <CollapsibleTrigger
      class="hover:bg-accent/50 focus-visible:ring-ring/50 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left outline-none focus-visible:ring-3"
    >
      <Wrench class="text-muted-foreground size-3.5 shrink-0" aria-hidden="true" />
      <span class="min-w-0 flex-1 truncate font-mono text-xs">{{ name }}</span>
      <span class="text-muted-foreground flex items-center gap-1 text-xs">
        <LoaderCircle v-if="status === 'running'" class="size-3.5 animate-spin" aria-hidden="true" />
        <Check v-else-if="status === 'done'" class="text-success size-3.5" aria-hidden="true" />
        <CircleX v-else class="text-destructive size-3.5" aria-hidden="true" />
        {{ status === "running" ? "Running" : status === "done" ? "Done" : "Failed" }}
      </span>
      <ChevronRight
        class="text-muted-foreground size-3.5 transition-transform"
        :class="open ? 'rotate-90' : ''"
        aria-hidden="true"
      />
    </CollapsibleTrigger>
    <CollapsibleContent>
      <div class="grid gap-2 border-t px-3 py-2">
        <div>
          <div class="text-muted-foreground mb-1 text-xs font-medium">Input</div>
          <pre class="bg-muted max-h-48 overflow-auto rounded-md p-2 text-xs">{{ json(part.input) }}</pre>
        </div>
        <div v-if="part.state === 'output-available'">
          <div class="text-muted-foreground mb-1 text-xs font-medium">Output</div>
          <pre class="bg-muted max-h-48 overflow-auto rounded-md p-2 text-xs">{{ json(part.output) }}</pre>
        </div>
        <div v-else-if="part.state === 'output-error'">
          <div class="text-muted-foreground mb-1 text-xs font-medium">Error</div>
          <pre class="bg-muted text-destructive overflow-auto rounded-md p-2 text-xs">{{ part.errorText }}</pre>
        </div>
      </div>
    </CollapsibleContent>
  </Collapsible>
</template>
