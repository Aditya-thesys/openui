import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { defineComponent } from "@openuidev/angular-lang";
import DOMPurify from "dompurify";
import { marked } from "marked";
import type { z } from "zod/v4";
import { textContentSchema, textContentSpec } from "./text-content.schema";

@Component({
  selector: "openui-text-content",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div data-openui="TextContent" class="prose-chat min-w-0" [innerHTML]="html()"></div>`,
})
export class TextContentView {
  readonly props = input.required<z.infer<typeof textContentSchema>>();
  protected readonly html = computed(() =>
    DOMPurify.sanitize(marked.parse(this.props().text ?? "", { async: false, gfm: true })),
  );
}

export const TextContent = defineComponent({ ...textContentSpec, component: TextContentView });
