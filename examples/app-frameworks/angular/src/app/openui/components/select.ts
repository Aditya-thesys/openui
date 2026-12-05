import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { defineComponent, injectIsStreaming, injectStateField } from "@openuidev/angular-lang";
import { HlmLabel } from "@spartan-ng/helm/label";
import { HlmSelectImports } from "@spartan-ng/helm/select";
import type { z } from "zod/v4";
import { injectFieldValidation } from "./field";
import { selectSchema, selectSpec } from "./select.schema";

@Component({
  selector: "openui-select",
  imports: [HlmSelectImports, HlmLabel, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div data-openui="Select" class="flex min-w-0 flex-col gap-2">
      <label hlmLabel class="text-base font-normal" [for]="check.id">
        {{ props().label }}
        @if (check.required()) {
          <span class="text-destructive -ms-1.5" aria-hidden="true">*</span>
        }
      </label>
      <hlm-select
        [(ngModel)]="field.value"
        (ngModelChange)="check.check($event)"
        [disabled]="isStreaming()"
      >
        <hlm-select-trigger
          class="w-full data-[size=default]:h-9 bg-field dark:bg-field border-input rounded-lg px-3 text-base md:text-base"
          [buttonId]="check.id"
          [aria-invalid]="check.error() ? true : undefined"
        >
          <hlm-select-value [placeholder]="props().placeholder || 'Select an option'" />
        </hlm-select-trigger>
        <hlm-select-content *hlmSelectPortal>
          @for (option of props().options ?? []; track $index) {
            <hlm-select-item [value]="option">{{ option }}</hlm-select-item>
          }
        </hlm-select-content>
      </hlm-select>
      @if (check.error()) {
        <p class="text-danger text-sm" role="alert" [id]="check.errorId">{{ check.error() }}</p>
      }
    </div>
  `,
})
export class SelectView {
  readonly props = input.required<z.infer<typeof selectSchema>>();
  protected readonly field = injectStateField(() => ({ name: this.props().name }));
  protected readonly isStreaming = injectIsStreaming();
  protected readonly check = injectFieldValidation(this.props, this.field.value);
}

export const Select = defineComponent({ ...selectSpec, component: SelectView });
