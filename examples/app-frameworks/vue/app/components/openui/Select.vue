<script setup lang="ts">
import {
  parseStructuredRules,
  useFormValidation,
  useIsStreaming,
  useStateField,
  type ComponentRenderProps,
} from "@openuidev/vue-lang";
import { computed, useId, watchEffect } from "vue";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import FieldShell from "./FieldShell.vue";
import type { SelectSchema } from "./Select.schema";

const p = defineProps<ComponentRenderProps<typeof SelectSchema>>();
const isStreaming = useIsStreaming();
const formValidation = useFormValidation();
// The value lives in the form state (never local state), so the submit action sends it.
const field = useStateField<string>(() => p.props.name);
const rules = computed(() => parseStructuredRules(p.props.rules));
const required = computed(() => rules.value.some((rule) => rule.type === "required"));
const error = computed(() => formValidation?.getFieldError(field.name));
const id = useId();

// Register the rules once the field has streamed in, so a primary Button validates the form.
watchEffect((onCleanup) => {
  const name = field.name;
  if (isStreaming.value || !formValidation || rules.value.length === 0) return;
  formValidation.registerField(name, rules.value, () => field.value);
  onCleanup(() => formValidation.unregisterField(name));
});

function onPick() {
  formValidation?.validateField(field.name, field.value, rules.value);
}
</script>

<template>
  <FieldShell
    data-openui="Select"
    :label="p.props.label"
    :input-id="id"
    :error-id="`${id}-error`"
    :error="error"
    :required="required"
  >
    <Select v-model="field.value" :name="field.name" :disabled="isStreaming" @update:model-value="onPick">
      <SelectTrigger
        :id="id"
        class="bg-field dark:bg-field w-full rounded-lg text-base shadow-none"
        :aria-invalid="error ? true : undefined"
        :aria-describedby="error ? `${id}-error` : undefined"
        :aria-required="required || undefined"
      >
        <SelectValue :placeholder="p.props.placeholder ?? 'Select…'" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem v-for="option in p.props.options ?? []" :key="option" :value="option">
          {{ option }}
        </SelectItem>
      </SelectContent>
    </Select>
  </FieldShell>
</template>
