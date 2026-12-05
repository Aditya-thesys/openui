<script lang="ts">
  import {
    ACTION_STEPS,
    getFormValidation,
    getOpenUIContext,
    type ActionPlan,
    type ComponentRenderProps,
  } from "@openuidev/svelte-lang";
  import { Button } from "$lib/components/ui/button";
  import type { ButtonSchema } from "../schemas";

  let { props }: ComponentRenderProps<typeof ButtonSchema> = $props();

  const ui = getOpenUIContext();
  const formValidation = getFormValidation();

  const variants = { primary: "default", secondary: "secondary", outline: "outline" } as const;
  const variant = $derived(props.variant ?? "primary");

  function onclick() {
    // At runtime the action prop holds the evaluated action plan.
    const plan = props.action as ActionPlan | undefined;
    // A primary button in a Form validates the form first when its action sends or changes data.
    if (formValidation && variant === "primary") {
      const needsValidation =
        !plan?.steps ||
        plan.steps.some(
          (step) =>
            step.type === ACTION_STEPS.ToAssistant ||
            step.type === "custom_action" ||
            (step.type === ACTION_STEPS.Run && step.refType === "mutation"),
        );
      if (needsValidation && !formValidation.validateForm()) return;
    }
    ui.triggerAction(props.label, ui.formName, props.action);
  }
</script>

<Button data-openui="Button" variant={variants[variant] ?? "default"} class="min-w-0 max-w-full whitespace-normal text-left h-auto min-h-9 py-2" disabled={ui.isStreaming} {onclick}>
  {props.label}
</Button>
