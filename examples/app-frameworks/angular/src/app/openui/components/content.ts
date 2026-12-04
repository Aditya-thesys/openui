import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { NgIcon, provideIcons } from "@ng-icons/core";
import {
  lucideCircleAlert,
  lucideCircleCheck,
  lucideInfo,
  lucideMinus,
  lucideTrendingDown,
  lucideTrendingUp,
  lucideTriangleAlert,
} from "@ng-icons/lucide";
import { HlmAlertImports } from "@spartan-ng/helm/alert";
import { HlmTableImports } from "@spartan-ng/helm/table";
import DOMPurify from "dompurify";
import { marked } from "marked";
import type { CalloutProps, StatProps, TableProps, TextContentProps } from "../schema";

@Component({
  selector: "openui-text-content",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div data-openui="TextContent" class="prose-chat min-w-0" [innerHTML]="html()"></div>`,
})
export class TextContentView {
  readonly props = input.required<TextContentProps>();
  protected readonly html = computed(() =>
    DOMPurify.sanitize(marked.parse(this.props().text ?? "", { async: false, gfm: true })),
  );
}

const calloutStyles = {
  info: { icon: "lucideInfo", tone: "border-chart-1/30 bg-chart-1/5 *:[ng-icon]:text-chart-1" },
  success: {
    icon: "lucideCircleCheck",
    tone: "border-chart-2/30 bg-chart-2/5 *:[ng-icon]:text-chart-2",
  },
  warning: {
    icon: "lucideTriangleAlert",
    tone: "border-chart-5/40 bg-chart-5/10 *:[ng-icon]:text-chart-5",
  },
  error: {
    icon: "lucideCircleAlert",
    tone: "border-destructive/30 bg-destructive/5 *:[ng-icon]:text-destructive",
  },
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
      [class]="style().tone"
      [attr.role]="props().variant === 'error' ? 'alert' : 'status'"
    >
      <ng-icon [name]="style().icon" aria-hidden="true" />
      <h4 hlmAlertTitle class="font-medium">{{ props().title }}</h4>
      @if (props().description) {
        <p hlmAlertDescription [innerHTML]="description()"></p>
      }
    </div>
  `,
})
export class CalloutView {
  readonly props = input.required<CalloutProps>();
  /** Inline markdown (bold, links, code) in the description. */
  protected readonly description = computed(() =>
    DOMPurify.sanitize(marked.parseInline(this.props().description ?? "", { async: false })),
  );
  protected readonly style = computed(
    () => calloutStyles[this.props().variant] ?? calloutStyles.info,
  );
}

@Component({
  selector: "openui-stat",
  imports: [NgIcon],
  providers: [provideIcons({ lucideTrendingUp, lucideTrendingDown, lucideMinus })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      data-openui="Stat"
      class="bg-card text-card-foreground flex h-full min-w-0 flex-col gap-1 rounded-xl border px-4 py-3 shadow-xs"
    >
      <span
        class="text-muted-foreground line-clamp-2 text-xs font-medium"
        [attr.title]="props().label"
        >{{ props().label }}</span
      >
      <span class="truncate text-2xl font-semibold tracking-tight tabular-nums">{{
        props().value
      }}</span>
      @if (props().change) {
        <span class="flex items-center gap-1 text-xs font-medium" [class]="trendClass()">
          <ng-icon [name]="trendIcon()" aria-hidden="true" />
          {{ props().change }}
        </span>
      }
    </div>
  `,
})
export class StatView {
  readonly props = input.required<StatProps>();
  protected readonly trendClass = computed(() => {
    const trend = this.props().trend;
    if (trend === "up") return "text-emerald-600 dark:text-emerald-400";
    if (trend === "down") return "text-red-600 dark:text-red-400";
    return "text-muted-foreground";
  });
  protected readonly trendIcon = computed(() => {
    const trend = this.props().trend;
    if (trend === "up") return "lucideTrendingUp";
    if (trend === "down") return "lucideTrendingDown";
    return "lucideMinus";
  });
}

@Component({
  selector: "openui-table",
  imports: [HlmTableImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      hlmTableContainer
      data-openui="Table"
      class="rounded-lg border"
      tabindex="0"
      role="region"
      [attr.aria-label]="props().caption || 'Table'"
    >
      <table hlmTable>
        @if (props().caption) {
          <caption hlmTableCaption class="mb-3">
            {{
              props().caption
            }}
          </caption>
        }
        <thead hlmTableHeader>
          <tr hlmTableRow>
            @for (column of props().columns ?? []; track $index) {
              <th hlmTableHead scope="col" class="px-3">{{ column }}</th>
            }
          </tr>
        </thead>
        <tbody hlmTableBody>
          @for (row of props().rows ?? []; track $index) {
            <tr hlmTableRow>
              @for (cell of row ?? []; track $index) {
                <td hlmTableCell class="px-3" [class.tabular-nums]="isNumber(cell)">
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
  readonly props = input.required<TableProps>();
  protected isNumber(cell: unknown): boolean {
    return typeof cell === "number";
  }
  protected format(cell: string | number | null | undefined): string {
    if (typeof cell === "number") return cell.toLocaleString();
    return cell ?? "";
  }
}
