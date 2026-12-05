<script setup lang="ts">
import { CircleAlert, RotateCcw } from "@lucide/vue";

defineProps<{ message: string }>();
defineEmits<{ retry: [] }>();
</script>

<template>
  <div
    class="bg-destructive/12 text-danger flex items-start gap-3 rounded-xl px-4 py-3 text-sm"
    role="alert"
  >
    <CircleAlert class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
    <p class="min-w-0 flex-1 break-words">{{ message }}</p>
    <button
      type="button"
      class="focus-visible:ring-ring inline-flex shrink-0 items-center gap-1.5 rounded-lg font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-2"
      @click="$emit('retry')"
    >
      <RotateCcw class="size-3.5" aria-hidden="true" />
      Retry
    </button>
  </div>
</template>
