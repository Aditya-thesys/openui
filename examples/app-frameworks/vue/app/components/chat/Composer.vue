<script setup lang="ts">
import { ArrowUp, Square } from "@lucide/vue";
import { ref } from "vue";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const props = defineProps<{ busy: boolean }>();
const emit = defineEmits<{ send: [text: string]; stop: [] }>();
const text = ref("");

function submit() {
  if (!text.value.trim() || props.busy) return;
  emit("send", text.value.trim());
  text.value = "";
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    submit();
  }
}
</script>

<template>
  <form class="flex items-end gap-2" @submit.prevent="submit">
    <Textarea
      v-model="text"
      rows="1"
      placeholder="Ask anything..."
      aria-label="Message"
      class="max-h-48 min-h-10 resize-none"
      @keydown="onKeydown"
    />
    <Button v-if="busy" type="button" size="icon" aria-label="Stop" @click="emit('stop')">
      <Square class="fill-current" />
    </Button>
    <Button v-else type="submit" size="icon" aria-label="Send" :disabled="!text.trim()">
      <ArrowUp />
    </Button>
  </form>
</template>
