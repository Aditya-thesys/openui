import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { RenderNode, defineComponent } from "@openuidev/angular-lang";
import type { z } from "zod/v4";
import { stackSchema, stackSpec } from "./stack.schema";

const gaps = { sm: "gap-3", md: "gap-4", lg: "gap-6" } as const;

@Component({
  selector: "openui-stack",
  imports: [RenderNode],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div data-openui="Stack" class="grid min-w-0" [class]="gapClass()">
      <openui-render-node [value]="props().children" />
    </div>
  `,
})
export class StackView {
  readonly props = input.required<z.infer<typeof stackSchema>>();
  protected readonly gapClass = computed(() => gaps[this.props().gap ?? "md"] ?? gaps.md);
}

export const Stack = defineComponent({ ...stackSpec, component: StackView });
