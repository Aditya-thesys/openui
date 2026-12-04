import {
  getFormValidation,
  getIsStreaming,
  parseStructuredRules,
  useStateField,
} from "@openuidev/svelte-lang";
import type { z } from "zod";
import type { rulesSchema } from "../schemas";

/**
 * Shared state for Input, Select and Textarea: the value lives in the OpenUI store (never local
 * state), the rules register with the enclosing Form once streaming ends, and the field's error
 * comes from the Form's validation.
 */
export function useFormField(props: () => { name: string; rules?: z.infer<typeof rulesSchema> }) {
  const isStreaming = getIsStreaming();
  const validation = getFormValidation();
  const field = useStateField(() => props().name);
  const rules = $derived(parseStructuredRules(props().rules));

  $effect(() => {
    if (isStreaming() || !validation || rules.length === 0) return;
    const name = field.name;
    validation.registerField(name, rules, () => field.value);
    return () => validation.unregisterField(name);
  });

  return {
    get name() {
      return field.name;
    },
    get value() {
      return field.value;
    },
    get disabled() {
      return isStreaming();
    },
    get required() {
      return rules.some((rule) => rule.type === "required");
    },
    get error() {
      return validation?.errors[field.name];
    },
    setValue(next: unknown) {
      field.setValue(next);
      if (rules.length) validation?.clearFieldError(field.name);
    },
    clearError() {
      validation?.clearFieldError(field.name);
    },
    validate(value: unknown) {
      if (rules.length) validation?.validateField(field.name, value, rules);
    },
  };
}
