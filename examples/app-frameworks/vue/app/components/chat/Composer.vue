<script setup lang="ts">
import { ArrowUp, Square } from "@lucide/vue";
import { computed, ref } from "vue";

const props = defineProps<{ busy: boolean }>();
const emit = defineEmits<{ send: [text: string]; stop: [] }>();

const text = ref("");
const textarea = ref<HTMLTextAreaElement>();
const canSend = computed(() => text.value.trim().length > 0 && !props.busy);

function submit() {
  if (!canSend.value) return;
  emit("send", text.value.trim());
  text.value = "";
}

function onKeydown(event: KeyboardEvent) {
  // Enter sends, Shift+Enter adds a line; never send while an IME composition is open.
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    submit();
  }
}

defineExpose({ focus: () => textarea.value?.focus() });
</script>

<template>
  <div
    class="bg-background flex min-h-14 items-end gap-2 rounded-[28px] border border-transparent py-[11px] pr-3 pl-6 shadow-(--composer-shadow)"
  >
    <label for="composer" class="sr-only">Message</label>
    <textarea
      id="composer"
      ref="textarea"
      v-model="text"
      rows="1"
      placeholder="Ask anything..."
      class="placeholder:text-muted-foreground max-h-48 min-h-8 flex-1 resize-none bg-transparent py-1 text-[15px] leading-6 outline-none [field-sizing:content]"
      @keydown="onKeydown"
    />
    <button
      v-if="busy"
      type="button"
      class="bg-ink text-ink-foreground focus-visible:ring-ring inline-flex size-8 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
      aria-label="Stop generating"
      @click="emit('stop')"
    >
      <Square class="size-3 fill-current" aria-hidden="true" />
    </button>
    <button
      v-else
      type="button"
      class="bg-ink text-ink-foreground focus-visible:ring-ring inline-flex size-8 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed"
      :disabled="!canSend"
      aria-label="Send message"
      @click="submit"
    >
      <ArrowUp class="size-4" aria-hidden="true" />
    </button>
  </div>
</template>
