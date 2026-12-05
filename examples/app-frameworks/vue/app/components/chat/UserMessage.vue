<script setup lang="ts">
defineProps<{ text: string }>();
</script>

<template>
  <div class="flex scroll-mt-4 justify-end" data-role="user">
    <div
      class="bg-ink text-ink-foreground max-w-[75%] rounded-[20px] px-4 py-2 text-sm leading-[21px] whitespace-pre-wrap"
      style="overflow-wrap: anywhere"
    >
      {{ text }}
    </div>
  </div>
</template>
