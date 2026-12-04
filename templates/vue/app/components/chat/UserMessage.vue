<script setup lang="ts">
defineProps<{ text: string }>();
</script>

<template>
  <div class="flex scroll-mt-4 justify-end" data-role="user">
    <div
      class="bg-primary text-primary-foreground max-w-[85%] rounded-2xl rounded-br-md px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap shadow-xs"
      style="overflow-wrap: anywhere"
    >
      {{ text }}
    </div>
  </div>
</template>
