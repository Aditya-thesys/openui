<script setup lang="ts">
import { computed } from "vue";
import { Label } from "@/components/ui/label";

const props = defineProps<{
  label: string;
  inputId: string;
  errorId: string;
  error?: string;
  required?: boolean;
}>();
// Models often mark required labels with "*" themselves: show one marker, from the rules.
const text = computed(() => (props.required ? props.label.replace(/\s*\*\s*$/, "") : props.label));
</script>

<template>
  <div class="flex min-w-0 flex-col gap-1.5">
    <Label :for="inputId">
      {{ text }}
      <span v-if="required" class="text-destructive" aria-hidden="true">*</span>
    </Label>
    <slot />
    <p v-if="error" :id="errorId" class="text-destructive text-xs font-medium" role="alert">
      {{ error }}
    </p>
  </div>
</template>
