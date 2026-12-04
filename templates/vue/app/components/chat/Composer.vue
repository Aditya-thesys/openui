<script setup lang="ts">
import { ArrowUp, Square } from "@lucide/vue";
import { computed, ref } from "vue";
import { Button } from "@/components/ui/button";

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
  <div class="from-app-background via-app-background bg-linear-to-t to-transparent pt-2">
    <form class="mx-auto w-full max-w-3xl px-4 pb-4" @submit.prevent="submit">
      <div
        class="bg-card focus-within:border-ring focus-within:ring-ring/30 flex items-end gap-2 rounded-2xl border p-2 shadow-sm transition-shadow focus-within:ring-3"
      >
        <label for="composer" class="sr-only">Message</label>
        <textarea
          id="composer"
          ref="textarea"
          v-model="text"
          rows="1"
          placeholder="Ask for a dashboard, a form, a comparison…"
          class="placeholder:text-muted-foreground max-h-48 min-h-9 flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-none [field-sizing:content]"
          @keydown="onKeydown"
        />
        <Button
          v-if="busy"
          type="button"
          size="icon"
          variant="secondary"
          class="rounded-xl"
          aria-label="Stop generating"
          @click="emit('stop')"
        >
          <Square class="size-3.5 fill-current" aria-hidden="true" />
        </Button>
        <Button
          v-else
          type="submit"
          size="icon"
          class="rounded-xl"
          :disabled="!canSend"
          aria-label="Send message"
        >
          <ArrowUp aria-hidden="true" />
        </Button>
      </div>
      <p class="text-muted-foreground mt-2 hidden text-center text-xs sm:block">
        Enter to send, Shift+Enter for a new line
      </p>
    </form>
  </div>
</template>
