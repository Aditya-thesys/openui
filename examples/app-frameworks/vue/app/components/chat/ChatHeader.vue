<script setup lang="ts">
import { SquarePen } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import AppLogo from "./AppLogo.vue";
import ThemeToggle from "./ThemeToggle.vue";

defineProps<{ canReset: boolean }>();
defineEmits<{ newChat: [] }>();
</script>

<template>
  <header class="bg-background/80 sticky top-0 z-20 border-b backdrop-blur">
    <div class="mx-auto flex h-14 max-w-3xl items-center gap-3 px-4">
      <AppLogo />
      <div class="min-w-0 flex-1">
        <h1 class="truncate text-sm font-semibold">OpenUI + Vue</h1>
        <p class="text-muted-foreground hidden truncate text-xs sm:block">
          Generative UI with Nuxt, the AI SDK and shadcn-vue
        </p>
      </div>
      <Button
        variant="ghost"
        size="sm"
        :disabled="!canReset"
        aria-label="New chat"
        @click="$emit('newChat')"
      >
        <SquarePen aria-hidden="true" />
        <span class="hidden sm:inline">New chat</span>
      </Button>
      <ThemeToggle />
    </div>
  </header>
</template>
