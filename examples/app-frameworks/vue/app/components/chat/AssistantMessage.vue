<script setup lang="ts">
import { Renderer, type ActionEvent, type OpenUIError } from "@openuidev/vue-lang";
import type { UIMessage } from "ai";
import { computed } from "vue";
import { library } from "@/components/openui/library";
import { messageText } from "@/lib/chat";

const props = defineProps<{ message: UIMessage; isStreaming: boolean }>();
const emit = defineEmits<{ action: [event: ActionEvent] }>();
const text = computed(() => messageText(props.message));

function onError(errors: OpenUIError[]) {
  // Mid-stream programs are often incomplete: report only what is left at the end.
  if (!props.isStreaming && errors.length > 0) console.warn("[openui]", errors);
}
</script>

<template>
  <Renderer.Root
    v-if="text"
    :response="text"
    :library="library"
    :is-streaming="isStreaming"
    @action="emit('action', $event)"
    @error="onError"
  >
    <Renderer.Content class="min-w-0" data-role="assistant" />
  </Renderer.Root>
</template>
