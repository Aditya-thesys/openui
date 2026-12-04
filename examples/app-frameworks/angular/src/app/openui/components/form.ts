import { ChangeDetectionStrategy, Component, computed, effect, input } from "@angular/core";
import {
  ACTION_STEPS,
  type ActionPlan,
  RenderNode,
  injectFormName,
  injectFormValidation,
  injectIsStreaming,
  injectOpenUiForm,
  injectStateField,
  injectTriggerAction,
  parseStructuredRules,
  provideOpenUiForm,
} from "@openuidev/angular-lang";
import { HlmButton } from "@spartan-ng/helm/button";
import { HlmInput } from "@spartan-ng/helm/input";
import { HlmLabel } from "@spartan-ng/helm/label";
import { HlmSelectImports } from "@spartan-ng/helm/select";
import { HlmTextarea } from "@spartan-ng/helm/textarea";
import type { ButtonProps, FormProps, InputProps, SelectProps, TextareaProps } from "../schema";

/**
 * A Form gives its fields a form name (their values are stored under it and sent with the
 * action as formState) and a validation context (a primary Button validates before it acts).
 */
@Component({
  selector: "openui-form",
  imports: [RenderNode],
  providers: [provideOpenUiForm()],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form
      data-openui="Form"
      class="flex min-w-0 flex-col gap-4"
      novalidate
      (submit)="$event.preventDefault()"
    >
      <openui-render-node [value]="props().fields" />
      @if (props().buttons?.length) {
        <div class="flex flex-wrap gap-2 pt-1">
          <openui-render-node [value]="props().buttons" />
        </div>
      }
    </form>
  `,
})
export class FormView {
  readonly props = input.required<FormProps>();
  private readonly form = injectOpenUiForm();

  constructor() {
    effect(() => this.form.name.set(this.props().name || undefined));
  }
}

let nextFieldId = 0;

/**
 * Shared wiring for Input, Select and Textarea: the value lives in the OpenUI store (never local
 * state), rules register with the form's validation once streaming ends, and errors show under
 * the field with aria-invalid / aria-describedby.
 */
abstract class FieldBase<P extends { name: string; label: string; rules?: unknown }> {
  abstract readonly props: () => P;
  private readonly stateField = injectStateField();
  protected readonly validation = injectFormValidation();
  protected readonly formName = injectFormName();
  protected readonly isStreaming = injectIsStreaming();
  protected readonly id = `openui-field-${nextFieldId++}`;
  protected readonly errorId = `${this.id}-error`;

  protected readonly field = computed(() => this.stateField<string>(this.props().name ?? ""));
  protected readonly value = computed(() => {
    const value = this.field().value;
    return value == null ? "" : String(value);
  });
  protected readonly rules = computed(() => parseStructuredRules(this.props().rules));
  protected readonly required = computed(() =>
    this.rules().some((rule) => rule.type === "required"),
  );
  protected readonly error = computed(() => this.validation?.getFieldError(this.props().name));

  constructor() {
    effect((onCleanup) => {
      const name = this.props().name;
      const rules = this.rules();
      const validation = this.validation;
      if (this.isStreaming() || !name || !rules.length || !validation) return;
      validation.registerField(name, rules, () => this.field().value);
      onCleanup(() => validation.unregisterField(name));
    });
  }

  protected setValue(value: string): void {
    this.field().setValue(value);
    if (this.rules().length) this.validation?.clearFieldError(this.props().name);
  }

  protected validate(value: string): void {
    if (this.rules().length) this.validation?.validateField(this.props().name, value, this.rules());
  }
}

@Component({
  selector: "openui-input",
  imports: [HlmInput, HlmLabel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div data-openui="Input" class="flex min-w-0 flex-col gap-2">
      <label hlmLabel [for]="id">
        {{ props().label }}
        @if (required()) {
          <span class="text-destructive" aria-hidden="true">*</span>
        }
      </label>
      <input
        hlmInput
        class="w-full"
        [id]="id"
        [name]="props().name"
        [type]="props().type || 'text'"
        [placeholder]="props().placeholder ?? ''"
        [value]="value()"
        [disabled]="isStreaming()"
        [attr.aria-invalid]="error() ? true : null"
        [attr.aria-describedby]="error() ? errorId : null"
        [attr.aria-required]="required() || null"
        (input)="setValue($any($event.target).value)"
        (blur)="validate($any($event.target).value)"
      />
      @if (error()) {
        <p [id]="errorId" role="alert" class="text-destructive text-xs">{{ error() }}</p>
      }
    </div>
  `,
})
export class InputView extends FieldBase<InputProps> {
  readonly props = input.required<InputProps>();
}

@Component({
  selector: "openui-textarea",
  imports: [HlmTextarea, HlmLabel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div data-openui="Textarea" class="flex min-w-0 flex-col gap-2">
      <label hlmLabel [for]="id">
        {{ props().label }}
        @if (required()) {
          <span class="text-destructive" aria-hidden="true">*</span>
        }
      </label>
      <textarea
        hlmTextarea
        class="min-h-20 w-full"
        [id]="id"
        [name]="props().name"
        [placeholder]="props().placeholder ?? ''"
        [value]="value()"
        [disabled]="isStreaming()"
        [attr.aria-invalid]="error() ? true : null"
        [attr.aria-describedby]="error() ? errorId : null"
        [attr.aria-required]="required() || null"
        (input)="setValue($any($event.target).value)"
        (blur)="validate($any($event.target).value)"
      ></textarea>
      @if (error()) {
        <p [id]="errorId" role="alert" class="text-destructive text-xs">{{ error() }}</p>
      }
    </div>
  `,
})
export class TextareaView extends FieldBase<TextareaProps> {
  readonly props = input.required<TextareaProps>();
}

@Component({
  selector: "openui-select",
  imports: [HlmSelectImports, HlmLabel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div data-openui="Select" class="flex min-w-0 flex-col gap-2">
      <label hlmLabel [for]="id">
        {{ props().label }}
        @if (required()) {
          <span class="text-destructive" aria-hidden="true">*</span>
        }
      </label>
      <hlm-select
        [value]="value() || null"
        [disabled]="isStreaming()"
        (valueChange)="choose($any($event))"
      >
        <hlm-select-trigger
          class="w-full"
          [buttonId]="id"
          [aria-invalid]="error() ? true : undefined"
        >
          <hlm-select-value [placeholder]="props().placeholder || 'Select an option'" />
        </hlm-select-trigger>
        <hlm-select-content *hlmSelectPortal>
          @for (option of props().options ?? []; track $index) {
            <hlm-select-item [value]="option">{{ option }}</hlm-select-item>
          }
        </hlm-select-content>
      </hlm-select>
      @if (error()) {
        <p [id]="errorId" role="alert" class="text-destructive text-xs">{{ error() }}</p>
      }
    </div>
  `,
})
export class SelectView extends FieldBase<SelectProps> {
  readonly props = input.required<SelectProps>();

  protected choose(value: string | null): void {
    this.setValue(value ?? "");
    this.validate(value ?? "");
  }
}

const buttonVariants = { primary: "default", secondary: "secondary", outline: "outline" } as const;

/** Steps that send or change data: a primary button validates its form before running them. */
function needsValidation(action: ActionPlan | undefined): boolean {
  if (!action?.steps) return true;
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
      [variant]="variant()"
      class="h-9 max-w-full px-3.5"
      [disabled]="isStreaming()"
      (click)="press()"
    >
      <span class="truncate">{{ props().label }}</span>
    </button>
  `,
})
export class ButtonView {
  readonly props = input.required<ButtonProps>();
  private readonly trigger = injectTriggerAction();
  private readonly formName = injectFormName();
  private readonly validation = injectFormValidation();
  protected readonly isStreaming = injectIsStreaming();
  protected readonly variant = computed(
    () => buttonVariants[this.props().variant ?? "primary"] ?? "default",
  );

  protected press(): void {
    if (this.isStreaming()) return;
    // At runtime the action prop is the evaluated ActionPlan.
    const action = this.props().action as ActionPlan | undefined;
    const isPrimary = (this.props().variant ?? "primary") === "primary";
    if (
      this.validation &&
      isPrimary &&
      needsValidation(action) &&
      !this.validation.validateForm()
    ) {
      return;
    }
    void this.trigger(this.props().label, this.formName, action);
  }
}
