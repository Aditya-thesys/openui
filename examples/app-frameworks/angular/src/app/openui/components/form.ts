import { ChangeDetectionStrategy, Component, effect, input } from "@angular/core";
import {
  RenderNode,
  defineComponent,
  injectOpenUiForm,
  provideOpenUiForm,
} from "@openuidev/angular-lang";
import type { z } from "zod/v4";
import { formSchema, formSpec } from "./form.schema";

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
      [attr.aria-label]="props().name"
      (submit)="$event.preventDefault()"
    >
      <openui-render-node [value]="props().fields" />
      @if (props().buttons?.length) {
        <div class="flex flex-wrap gap-2">
          <openui-render-node [value]="props().buttons" />
        </div>
      }
    </form>
  `,
})
export class FormView {
  readonly props = input.required<z.infer<typeof formSchema>>();
  private readonly form = injectOpenUiForm();

  constructor() {
    effect(() => this.form.name.set(this.props().name || undefined));
  }
}

export const Form = defineComponent({ ...formSpec, component: FormView });
