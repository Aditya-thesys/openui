<script setup lang="ts">
import { SquarePen } from "@lucide/vue";

defineEmits<{ newChat: [] }>();
</script>

<template>
  <button
    type="button"
    class="bg-ink text-ink-foreground focus-visible:ring-ring inline-flex size-8 items-center justify-center rounded-full transition-opacity outline-none hover:opacity-85 focus-visible:ring-2 focus-visible:ring-offset-2"
    aria-label="New chat"
    title="New chat"
    @click="$emit('newChat')"
  >
    <SquarePen class="size-4" aria-hidden="true" />
  </button>
</template>
