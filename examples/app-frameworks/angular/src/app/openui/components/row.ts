import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { RenderNode, defineComponent } from "@openuidev/angular-lang";
import type { z } from "zod/v4";
import { rowSchema, rowSpec } from "./row.schema";

/**
 * A wrapping flex row. Component hosts are display: contents, so the row's flex items are the
 * components' own elements: Stat, Card and Callout grow from 14rem, Buttons keep their width.
 */
@Component({
  selector: "openui-row",
  imports: [RenderNode],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div data-openui="Row" class="flex min-w-0 flex-wrap gap-3">
      <openui-render-node [value]="props().children" />
    </div>
  `,
})
export class RowView {
  readonly props = input.required<z.infer<typeof rowSchema>>();
}

export const Row = defineComponent({ ...rowSpec, component: RowView });
