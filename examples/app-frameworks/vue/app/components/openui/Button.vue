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
import { computed } from "vue";
import type { ButtonSchema } from "#shared/openui/library";
import { Button } from "@/components/ui/button";

const p = defineProps<ComponentRenderProps<typeof ButtonSchema>>();
const triggerAction = useTriggerAction();
const formName = useFormName();
const formValidation = useFormValidation();
const isStreaming = useIsStreaming();

const variant = computed(
  () => ({ primary: "default", secondary: "secondary", outline: "outline" }) as const,
);

function onClick() {
  const action = p.props.action as ActionPlan | undefined;
  const kind = p.props.variant ?? "primary";
  // A primary button in a form validates it first when its action sends or saves the form.
  if (formValidation && kind === "primary") {
    const needsValidation =
      !action?.steps ||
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
    :variant="variant[p.props.variant ?? 'primary']"
    :disabled="isStreaming"
    class="h-auto min-h-9 max-w-full py-2 whitespace-normal"
    @click="onClick"
  >
    {{ p.props.label }}
  </Button>
</template>
