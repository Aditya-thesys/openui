<script setup lang="ts">
import { Monitor, Moon, Sun } from "@lucide/vue";
import { useTheme, type ThemePreference } from "@/composables/useTheme";

const { preference } = useTheme();
const options: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light theme", icon: Sun },
  { value: "dark", label: "Dark theme", icon: Moon },
  { value: "system", label: "System theme", icon: Monitor },
];
</script>

<template>
  <div role="radiogroup" aria-label="Theme" class="bg-muted inline-flex items-center rounded-lg p-0.5">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      role="radio"
      :aria-checked="preference === option.value"
      :aria-label="option.label"
      :title="option.label"
      class="focus-visible:ring-ring/50 inline-flex size-7 items-center justify-center rounded-md transition-colors outline-none focus-visible:ring-3"
      :class="
        preference === option.value
          ? 'bg-background text-foreground shadow-sm'
          : 'text-muted-foreground hover:text-foreground'
      "
      @click="preference = option.value"
    >
      <component :is="option.icon" class="size-4" aria-hidden="true" />
    </button>
  </div>
</template>
