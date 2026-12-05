<script setup lang="ts">
import {
  parseStructuredRules,
  useFormValidation,
  useIsStreaming,
  useStateField,
  type ComponentRenderProps,
} from "@openuidev/vue-lang";
import { computed, useId, watchEffect } from "vue";
import { Input } from "@/components/ui/input";
import FieldShell from "./FieldShell.vue";
import type { InputSchema } from "./Input.schema";

const p = defineProps<ComponentRenderProps<typeof InputSchema>>();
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
</script>

<template>
  <FieldShell
    data-openui="Input"
    :label="p.props.label"
    :input-id="id"
    :error-id="`${id}-error`"
    :error="error"
    :required="required"
  >
    <Input
      :id="id"
      v-model="field.value"
      :name="field.name"
      :type="p.props.type ?? 'text'"
      :placeholder="p.props.placeholder ?? ''"
      :disabled="isStreaming"
      :aria-invalid="error ? true : undefined"
      :aria-describedby="error ? `${id}-error` : undefined"
      :aria-required="required || undefined"
      class="bg-field dark:bg-field rounded-lg text-base shadow-none md:text-base"
      @update:model-value="formValidation?.clearFieldError(field.name)"
      @blur="formValidation?.validateField(field.name, field.value, rules)"
    />
  </FieldShell>
</template>
