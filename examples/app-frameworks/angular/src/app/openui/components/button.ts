import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import {
  ACTION_STEPS,
  type ActionPlan,
  defineComponent,
  injectFormName,
  injectFormValidation,
  injectIsStreaming,
  injectTriggerAction,
} from "@openuidev/angular-lang";
import { HlmButton } from "@spartan-ng/helm/button";
import type { z } from "zod/v4";
import { buttonSchema, buttonSpec } from "./button.schema";

const variants = {
  primary: "default",
  secondary: "secondary",
  outline: "outline",
} as const;

/** The evaluated action prop is an ActionPlan ({ steps }) at runtime. */
function isActionPlan(action: unknown): action is ActionPlan {
  return typeof action === "object" && action !== null && "steps" in action;
}

/**
 * Steps that send or change data: a primary button validates its form before running them
 * (as react-ui's Button). A button without an action sends its label, so it validates too.
 */
function needsValidation(action: unknown): boolean {
  if (!isActionPlan(action)) return true;
  return action.steps.some(
    (step) =>
      step.type === ACTION_STEPS.ToAssistant ||
      step.type === "custom_action" ||
      (step.type === ACTION_STEPS.Run && step.refType === "mutation"),
  );
}

@Component({
  selector: "openui-button",
  imports: [HlmButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      hlmBtn
      data-openui="Button"
      type="button"
      class="h-9 max-w-full justify-self-start px-2.5 text-base font-normal"
      [class]="variantClass()"
      [variant]="variant()"
      [disabled]="isStreaming()"
      (click)="press()"
    >
      <span class="truncate">{{ props().label }}</span>
    </button>
  `,
})
export class ButtonView {
  readonly props = input.required<z.infer<typeof buttonSchema>>();
  private readonly trigger = injectTriggerAction();
  private readonly formName = injectFormName();
  private readonly validation = injectFormValidation();
  protected readonly isStreaming = injectIsStreaming();
  protected readonly variant = computed(() => variants[this.props().variant ?? "primary"]);
  /** Outline buttons take the field border, as the React example. */
  protected readonly variantClass = computed(() =>
    this.variant() === "outline" ? "border-input bg-transparent dark:bg-transparent" : "",
  );

  protected press(): void {
    if (this.isStreaming()) return;
    const { label, action, variant = "primary" } = this.props();
    const validate = this.validation && variant === "primary" && needsValidation(action);
    if (validate && !this.validation.validateForm()) return;
    void this.trigger(label, this.formName(), action);
  }
}

export const Button = defineComponent({ ...buttonSpec, component: ButtonView });
