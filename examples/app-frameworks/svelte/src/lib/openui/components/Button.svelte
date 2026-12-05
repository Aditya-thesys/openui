<script module lang="ts">
  import { action } from "@openuidev/svelte-lang";
  import { z } from "zod/v4";

  export const schema = z.object({
    label: z.string(),
    action: action().optional(),
    variant: z.enum(["primary", "secondary", "outline"]).optional(),
  });
</script>

<script lang="ts">
  import {
    ACTION_STEPS,
    getFormValidation,
    getOpenUIContext,
    type ActionPlan,
    type ComponentRenderProps,
  } from "@openuidev/svelte-lang";
  import { Button } from "$lib/components/ui/button";

  let { props }: ComponentRenderProps<typeof schema> = $props();

  const ui = getOpenUIContext();
  const validation = getFormValidation();

  const variants = { primary: "default", secondary: "secondary", outline: "outline" } as const;
  const variant = $derived(props.variant ?? "primary");

  // At runtime the action prop holds the evaluated action plan (its JSON type is the legacy shape).
  const isActionPlan = (value: unknown): value is ActionPlan =>
    typeof value === "object" && value !== null && "steps" in value && Array.isArray(value.steps);

  function onclick() {
    // A primary button in a Form validates the form first when its action sends or changes data.
    if (validation && variant === "primary") {
      const needsValidation =
        !isActionPlan(props.action) ||
        props.action.steps.some(
          (step) =>
            step.type === ACTION_STEPS.ToAssistant ||
            step.type === "custom_action" ||
            (step.type === ACTION_STEPS.Run && step.refType === "mutation"),
        );
      if (needsValidation && !validation.validateForm()) return;
    }
    ui.triggerAction(props.label, ui.formName, props.action);
  }
</script>

<Button
  data-openui="Button"
  variant={variants[variant] ?? "default"}
  class={[
    "h-auto min-h-9 max-w-full min-w-0 rounded-lg px-2.5 py-[7px] text-left text-base font-normal whitespace-normal",
    variant !== "primary" && "border-input dark:border-input hover:bg-muted bg-transparent shadow-none dark:bg-transparent",
  ]}
  disabled={ui.isStreaming}
  {onclick}
>
  {props.label}
</Button>
