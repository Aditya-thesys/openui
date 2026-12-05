<script setup lang="ts">
import {
  ACTION_STEPS,
  useFormName,
  useFormValidation,
  useIsStreaming,
  useTriggerAction,
  type ActionPlan,
  type ComponentRenderProps,
} from "@openuidev/vue-lang";
import { Button } from "@/components/ui/button";
import type { ButtonSchema } from "./Button.schema";

const p = defineProps<ComponentRenderProps<typeof ButtonSchema>>();
const triggerAction = useTriggerAction();
const formName = useFormName();
const formValidation = useFormValidation();
const isStreaming = useIsStreaming();

const variants = { primary: "default", secondary: "secondary", outline: "outline" } as const;

// The action prop arrives as an action plan (`@ToAssistant(...)`), or a legacy `{ type }` object.
function isActionPlan(action: unknown): action is ActionPlan {
  return typeof action === "object" && action !== null && "steps" in action && Array.isArray(action.steps);
}

function onClick() {
  const action = p.props.action;
  // A primary button in a form validates it first when its action sends or saves the form.
  if (formValidation && (p.props.variant ?? "primary") === "primary") {
    const needsValidation =
      !isActionPlan(action) ||
      action.steps.some(
        (step) =>
          step.type === ACTION_STEPS.ToAssistant ||
          step.type === "custom_action" ||
          (step.type === ACTION_STEPS.Run && step.refType === "mutation"),
      );
    if (needsValidation && !formValidation.validateForm()) return;
  }
  void triggerAction(p.props.label, formName?.value, action);
}
</script>

<template>
  <Button
    data-openui="Button"
    type="button"
    :variant="variants[p.props.variant ?? 'primary']"
    :disabled="isStreaming"
    class="h-auto min-h-9 max-w-full rounded-lg px-2.5 py-[7px] text-base font-normal whitespace-normal shadow-none"
    :class="p.props.variant === 'outline' ? 'border-input bg-transparent dark:bg-transparent' : ''"
    @click="onClick"
  >
    {{ p.props.label }}
  </Button>
</template>
