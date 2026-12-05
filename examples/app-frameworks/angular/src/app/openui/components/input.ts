import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { defineComponent, injectIsStreaming, injectStateField } from "@openuidev/angular-lang";
import { HlmInput } from "@spartan-ng/helm/input";
import { HlmLabel } from "@spartan-ng/helm/label";
import type { z } from "zod/v4";
import { injectFieldValidation } from "./field";
import { inputSchema, inputSpec } from "./input.schema";

@Component({
  selector: "openui-input",
  imports: [HlmInput, HlmLabel, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div data-openui="Input" class="flex min-w-0 flex-col gap-2">
      <label hlmLabel class="text-base font-normal" [for]="check.id">
        {{ props().label }}
        @if (check.required()) {
          <span class="text-destructive -ms-1.5" aria-hidden="true">*</span>
        }
      </label>
      <input
        hlmInput
        class="h-9 bg-field dark:bg-field border-input rounded-lg px-3 text-base md:text-base"
        [id]="check.id"
        [name]="props().name"
        [type]="props().type || 'text'"
        [placeholder]="props().placeholder ?? ''"
        [(ngModel)]="field.value"
        (ngModelChange)="check.clear()"
        (blur)="check.check(field.value())"
        [disabled]="isStreaming()"
        [attr.aria-invalid]="check.error() ? true : null"
        [attr.aria-describedby]="check.error() ? check.errorId : null"
        [attr.aria-required]="check.required() || null"
      />
      @if (check.error()) {
        <p class="text-danger text-sm" role="alert" [id]="check.errorId">{{ check.error() }}</p>
      }
    </div>
  `,
})
export class InputView {
  readonly props = input.required<z.infer<typeof inputSchema>>();
  protected readonly field = injectStateField(() => ({ name: this.props().name }));
  protected readonly isStreaming = injectIsStreaming();
  protected readonly check = injectFieldValidation(this.props, this.field.value);
}

export const Input = defineComponent({ ...inputSpec, component: InputView });
