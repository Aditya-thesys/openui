<script setup lang="ts">
import { Moon, Sun } from "@lucide/vue";
import { useTheme } from "@/composables/useTheme";

const { isDark, toggle } = useTheme();
</script>

<template>
  <button
    type="button"
    class="text-foreground hover:bg-accent focus-visible:ring-ring inline-flex size-8 items-center justify-center rounded-full transition-colors outline-none focus-visible:ring-2"
    :aria-label="isDark ? 'Switch to light theme' : 'Switch to dark theme'"
    :title="isDark ? 'Light theme' : 'Dark theme'"
    @click="toggle"
  >
    <Sun v-if="isDark" class="size-4" aria-hidden="true" />
    <Moon v-else class="size-4" aria-hidden="true" />
  </button>
</template>
