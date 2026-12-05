import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { NgIcon, provideIcons } from "@ng-icons/core";
import { lucideMinus, lucideTrendingDown, lucideTrendingUp } from "@ng-icons/lucide";
import { defineComponent } from "@openuidev/angular-lang";
import type { z } from "zod/v4";
import { statSchema, statSpec } from "./stat.schema";

@Component({
  selector: "openui-stat",
  imports: [NgIcon],
  providers: [provideIcons({ lucideTrendingUp, lucideTrendingDown, lucideMinus })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      data-openui="Stat"
      class="bg-muted flex min-w-0 flex-[1_1_14rem] flex-col gap-0.5 rounded-xl border px-3 py-2.5"
    >
      <span class="text-muted-foreground line-clamp-2 text-sm" [attr.title]="props().label">{{
        props().label
      }}</span>
      <span class="truncate text-xl font-semibold tabular-nums">{{ props().value }}</span>
      @if (props().change) {
        <span class="flex items-center gap-1 text-sm" [class]="trendClass()">
          <ng-icon [name]="trendIcon()" aria-hidden="true" />
          {{ props().change }}
        </span>
      }
    </div>
  `,
})
export class StatView {
  readonly props = input.required<z.infer<typeof statSchema>>();
  protected readonly trendClass = computed(() => {
    const trend = this.props().trend;
    if (trend === "up") return "text-success";
    if (trend === "down") return "text-danger";
    return "text-muted-foreground";
  });
  protected readonly trendIcon = computed(() => {
    const trend = this.props().trend;
    if (trend === "up") return "lucideTrendingUp";
    if (trend === "down") return "lucideTrendingDown";
    return "lucideMinus";
  });
}

export const Stat = defineComponent({ ...statSpec, component: StatView });
