<script setup lang="ts">
import NewChatButton from "./NewChatButton.vue";
import ThemeToggle from "./ThemeToggle.vue";

defineProps<{ title: string }>();
defineEmits<{ newChat: [] }>();
</script>

<template>
  <header class="flex h-14 shrink-0 items-center gap-3 px-4 md:justify-center">
    <!-- Mobile: the app name and the actions (the rail holds them on wider screens). -->
    <h1 class="flex-1 truncate text-base md:hidden">OpenUI + Vue</h1>
    <p class="hidden max-w-md truncate text-sm md:block" :title="title">{{ title }}</p>
    <div class="flex items-center gap-2 md:hidden">
      <ThemeToggle />
      <NewChatButton @new-chat="$emit('newChat')" />
    </div>
  </header>
</template>
