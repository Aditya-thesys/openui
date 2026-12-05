import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { defineComponent, injectIsStreaming, injectStateField } from "@openuidev/angular-lang";
import { HlmLabel } from "@spartan-ng/helm/label";
import { HlmTextarea } from "@spartan-ng/helm/textarea";
import type { z } from "zod/v4";
import { injectFieldValidation } from "./field";
import { textareaSchema, textareaSpec } from "./textarea.schema";

@Component({
  selector: "openui-textarea",
  imports: [HlmTextarea, HlmLabel, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div data-openui="Textarea" class="flex min-w-0 flex-col gap-2">
      <label hlmLabel class="text-base font-normal" [for]="check.id">
        {{ props().label }}
        @if (check.required()) {
          <span class="text-destructive -ms-1.5" aria-hidden="true">*</span>
        }
      </label>
      <textarea
        hlmTextarea
        class="min-h-28 py-2 bg-field dark:bg-field border-input rounded-lg px-3 text-base md:text-base"
        [id]="check.id"
        [name]="props().name"
        [placeholder]="props().placeholder ?? ''"
        [(ngModel)]="field.value"
        (ngModelChange)="check.clear()"
        (blur)="check.check(field.value())"
        [disabled]="isStreaming()"
        [attr.aria-invalid]="check.error() ? true : null"
        [attr.aria-describedby]="check.error() ? check.errorId : null"
        [attr.aria-required]="check.required() || null"
      ></textarea>
      @if (check.error()) {
        <p class="text-danger text-sm" role="alert" [id]="check.errorId">{{ check.error() }}</p>
      }
    </div>
  `,
})
export class TextareaView {
  readonly props = input.required<z.infer<typeof textareaSchema>>();
  protected readonly field = injectStateField(() => ({ name: this.props().name }));
  protected readonly isStreaming = injectIsStreaming();
  protected readonly check = injectFieldValidation(this.props, this.field.value);
}

export const Textarea = defineComponent({ ...textareaSpec, component: TextareaView });
