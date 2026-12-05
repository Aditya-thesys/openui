import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { NgIcon, provideIcons } from "@ng-icons/core";
import {
  lucideCircleAlert,
  lucideCircleCheck,
  lucideInfo,
  lucideTriangleAlert,
} from "@ng-icons/lucide";
import { defineComponent } from "@openuidev/angular-lang";
import { HlmAlertImports } from "@spartan-ng/helm/alert";
import DOMPurify from "dompurify";
import { marked } from "marked";
import type { z } from "zod/v4";
import { calloutSchema, calloutSpec } from "./callout.schema";

const calloutStyles = {
  info: { icon: "lucideInfo", tone: "bg-muted *:[ng-icon]:text-primary" },
  success: { icon: "lucideCircleCheck", tone: "bg-success/10 *:[ng-icon]:text-success" },
  warning: { icon: "lucideTriangleAlert", tone: "bg-chart-3/15 *:[ng-icon]:text-chart-3" },
  error: { icon: "lucideCircleAlert", tone: "bg-destructive/10 *:[ng-icon]:text-danger" },
} as const;

@Component({
  selector: "openui-callout",
  imports: [HlmAlertImports, NgIcon],
  providers: [
    provideIcons({ lucideInfo, lucideCircleCheck, lucideTriangleAlert, lucideCircleAlert }),
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      hlmAlert
      data-openui="Callout"
      class="min-w-0 flex-[1_1_14rem] rounded-xl border-0 px-3 py-2.5 text-base"
      [class]="style().tone"
      [attr.role]="props().variant === 'error' ? 'alert' : 'status'"
    >
      <ng-icon [name]="style().icon" aria-hidden="true" />
      <h4 hlmAlertTitle class="font-semibold">{{ props().title }}</h4>
      @if (props().description) {
        <p hlmAlertDescription class="text-base" [innerHTML]="description()"></p>
      }
    </div>
  `,
})
export class CalloutView {
  readonly props = input.required<z.infer<typeof calloutSchema>>();
  /** Inline markdown (bold, links, code) in the description. */
  protected readonly description = computed(() =>
    DOMPurify.sanitize(marked.parseInline(this.props().description ?? "", { async: false })),
  );
  protected readonly style = computed(
    () => calloutStyles[this.props().variant] ?? calloutStyles.info,
  );
}

export const Callout = defineComponent({ ...calloutSpec, component: CalloutView });
