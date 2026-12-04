import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { RenderNode } from "@openuidev/angular-lang";
import { HlmCardImports } from "@spartan-ng/helm/card";
import type { CardProps, RowProps, StackProps } from "../schema";

const gaps = { sm: "gap-2", md: "gap-4", lg: "gap-6" } as const;

@Component({
  selector: "openui-stack",
  imports: [RenderNode],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div data-openui="Stack" class="flex min-w-0 flex-col" [class]="gapClass()">
      <openui-render-node [value]="props().children" />
    </div>
  `,
})
export class StackView {
  readonly props = input.required<StackProps>();
  protected readonly gapClass = computed(() => gaps[this.props().gap ?? "md"] ?? gaps.md);
}

@Component({
  selector: "openui-row",
  imports: [RenderNode],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      data-openui="Row"
      class="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-3"
    >
      <openui-render-node [value]="props().children" />
    </div>
  `,
})
export class RowView {
  readonly props = input.required<RowProps>();
}

@Component({
  selector: "openui-card",
  imports: [RenderNode, HlmCardImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section hlmCard data-openui="Card" class="h-full min-w-0">
      @if (props().title || props().description) {
        <div hlmCardHeader>
          @if (props().title) {
            <h3 hlmCardTitle>{{ props().title }}</h3>
          }
          @if (props().description) {
            <p hlmCardDescription>{{ props().description }}</p>
          }
        </div>
      }
      <div hlmCardContent class="flex min-w-0 flex-col gap-4">
        <openui-render-node [value]="props().children" />
      </div>
    </section>
  `,
})
export class CardView {
  readonly props = input.required<CardProps>();
}
