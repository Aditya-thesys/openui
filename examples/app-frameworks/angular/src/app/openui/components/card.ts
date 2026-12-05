import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { RenderNode, defineComponent } from "@openuidev/angular-lang";
import { HlmCardImports } from "@spartan-ng/helm/card";
import type { z } from "zod/v4";
import { cardSchema, cardSpec } from "./card.schema";

@Component({
  selector: "openui-card",
  imports: [RenderNode, HlmCardImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      hlmCard
      data-openui="Card"
      class="border-border min-w-0 flex-[1_1_14rem] gap-4 border bg-transparent py-4 text-base ring-0"
    >
      @if (props().title || props().description) {
        <div hlmCardHeader class="gap-1">
          @if (props().title) {
            <h3 hlmCardTitle class="text-lg leading-tight font-semibold">{{ props().title }}</h3>
          }
          @if (props().description) {
            <p hlmCardDescription class="text-base">{{ props().description }}</p>
          }
        </div>
      }
      <div hlmCardContent class="grid min-w-0 gap-4">
        <openui-render-node [value]="props().children" />
      </div>
    </section>
  `,
})
export class CardView {
  readonly props = input.required<z.infer<typeof cardSchema>>();
}

export const Card = defineComponent({ ...cardSpec, component: CardView });
