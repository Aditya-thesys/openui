import { type Signal, computed, effect } from "@angular/core";
import {
  injectFormValidation,
  injectIsStreaming,
  parseStructuredRules,
} from "@openuidev/angular-lang";
import type { z } from "zod/v4";
import type { rulesSchema } from "./rules";

let nextFieldId = 0;

/**
 * Validation wiring shared by Input, Select and Textarea: once streaming ends the field's rules
 * register with the enclosing Form's validation (so a primary Button can validate the form), and
 * the field's error is exposed for the template (shown under the field with aria-describedby).
 */
export function injectFieldValidation(
  props: () => { name: string; rules?: z.infer<typeof rulesSchema> },
  value: Signal<unknown>,
) {
  const validation = injectFormValidation();
  const isStreaming = injectIsStreaming();
  const id = `openui-field-${nextFieldId++}`;
  const rules = computed(() => parseStructuredRules(props().rules));

  effect((onCleanup) => {
    const name = props().name;
    if (isStreaming() || !name || !rules().length || !validation) return;
    validation.registerField(name, rules(), () => value());
    onCleanup(() => validation.unregisterField(name));
  });

  return {
    id,
    errorId: `${id}-error`,
    required: computed(() => rules().some((rule) => rule.type === "required")),
    error: computed(() => validation?.getFieldError(props().name)),
    /** Clears the error while the user edits the field. */
    clear: () => {
      if (rules().length) validation?.clearFieldError(props().name);
    },
    /** Checks the field (on blur, or when a Select changes). */
    check: (current: unknown) => {
      if (rules().length) validation?.validateField(props().name, current, rules());
    },
  };
}
