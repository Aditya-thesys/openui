import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { defineComponent } from "@openuidev/angular-lang";
import { HlmTableImports } from "@spartan-ng/helm/table";
import type { z } from "zod/v4";
import { tableSchema, tableSpec } from "./table.schema";

@Component({
  selector: "openui-table",
  imports: [HlmTableImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      hlmTableContainer
      data-openui="Table"
      class="rounded-xl border"
      tabindex="0"
      role="region"
      [attr.aria-label]="props().caption || 'Table'"
    >
      <table hlmTable class="text-base">
        @if (props().caption) {
          <caption hlmTableCaption class="mb-3 text-sm">
            {{
              props().caption
            }}
          </caption>
        }
        <thead hlmTableHeader>
          <tr hlmTableRow class="hover:bg-transparent">
            @for (column of props().columns ?? []; track $index) {
              <th hlmTableHead scope="col" class="text-muted-foreground px-3 text-sm font-normal">
                {{ column }}
              </th>
            }
          </tr>
        </thead>
        <tbody hlmTableBody>
          @for (row of props().rows ?? []; track $index) {
            <tr hlmTableRow>
              @for (cell of row ?? []; track $index) {
                <td hlmTableCell class="px-3 py-2.5" [class.tabular-nums]="isNumber(cell)">
                  {{ format(cell) }}
                </td>
              }
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class TableView {
  readonly props = input.required<z.infer<typeof tableSchema>>();
  protected isNumber(cell: unknown): boolean {
    return typeof cell === "number";
  }
  protected format(cell: string | number | null | undefined): string {
    if (typeof cell === "number") return cell.toLocaleString();
    return cell ?? "";
  }
}

export const Table = defineComponent({ ...tableSpec, component: TableView });
