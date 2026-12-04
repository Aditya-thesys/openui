<script setup lang="ts">
import { Renderer, type ActionEvent, type OpenUIError } from "@openuidev/vue-lang";
import { isToolUIPart, type UIMessage } from "ai";
import { computed } from "vue";
import { library } from "@/lib/library";
import { messageText } from "@/lib/chat";
import ThinkingIndicator from "./ThinkingIndicator.vue";
import ToolCall from "./ToolCall.vue";

const props = defineProps<{
  message: UIMessage;
  isStreaming: boolean;
  onAction: (event: ActionEvent) => void;
}>();

const text = computed(() => messageText(props.message));
const toolParts = computed(() => props.message.parts.filter(isToolUIPart));

function onError(errors: OpenUIError[]) {
  // Mid-stream programs are often incomplete; report only what is left once the answer is done.
  // A production app can send these back to the model to fix its output.
  if (!props.isStreaming && errors.length > 0) console.warn("[openui]", errors);
}
</script>

<template>
  <div class="flex min-w-0 flex-col gap-3" data-role="assistant" :aria-busy="isStreaming">
    <div v-if="toolParts.length" class="flex flex-col gap-2">
      <ToolCall v-for="part in toolParts" :key="part.toolCallId" :part="part" />
    </div>
    <Renderer
      v-if="text"
      :response="text"
      :library="library"
      :is-streaming="isStreaming"
      :on-action="onAction"
      :on-error="onError"
    />
    <ThinkingIndicator v-else-if="isStreaming" />
  </div>
</template>
