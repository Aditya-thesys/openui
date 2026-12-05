import {
  parseStructuredRules,
  useFormValidation,
  useIsStreaming,
  useStateField,
} from "@openuidev/vue-lang";
import { computed, useId, watchEffect } from "vue";

/**
 * A form field's value, validation and ids, shared by Input, Select and Textarea.
 * The value lives in the OpenUI form state (never in local state), so it survives re-renders
 * while the answer streams and travels with the action that submits the form. `value` is
 * writable, so an input binds with `v-model="value"`; writing it also clears the field's error.
 */
export function useOpenUIField(props: () => { name: string; rules?: unknown }) {
  const isStreaming = useIsStreaming();
  const formValidation = useFormValidation();
  const field = useStateField(() => props().name);
  const rules = computed(() => parseStructuredRules(props().rules));
  const uid = useId();

  // Register the rules once the field has finished streaming, so the form validates it on submit.
  watchEffect((onCleanup) => {
    const name = field.name;
    if (isStreaming.value || !formValidation || rules.value.length === 0) return;
    formValidation.registerField(name, rules.value, () => field.value);
    onCleanup(() => formValidation.unregisterField(name));
  });

  const error = computed(() => formValidation?.getFieldError(field.name));
  const value = computed({
    get: () => field.value as string | number | undefined,
    set: (next) => {
      field.value = next;
      if (rules.value.length > 0) formValidation?.clearFieldError(field.name);
    },
  });

  return {
    field,
    value,
    error,
    isStreaming,
    inputId: `${uid}-field`,
    errorId: `${uid}-error`,
    required: computed(() => rules.value.some((rule) => rule.type === "required")),
    validate() {
      if (rules.value.length > 0)
        formValidation?.validateField(field.name, field.value, rules.value);
    },
  };
}
