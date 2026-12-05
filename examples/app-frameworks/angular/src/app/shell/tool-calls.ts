import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { NgIcon, provideIcons } from "@ng-icons/core";
import { lucideChevronRight, lucideSettings2 } from "@ng-icons/lucide";
import { HlmSpinner } from "@spartan-ng/helm/spinner";
import { type DynamicToolUIPart, type ToolUIPart, getToolName } from "ai";

type ToolPart = ToolUIPart | DynamicToolUIPart;

const running = (part: ToolPart) =>
  part.state === "input-streaming" || part.state === "input-available";

/**
 * The tool calls of one assistant turn as a quiet "Behind the scenes" row; expanding it shows
 * each tool with its input and output JSON.
 */
@Component({
  selector: "app-tool-calls",
  imports: [NgIcon, HlmSpinner],
  providers: [provideIcons({ lucideChevronRight, lucideSettings2 })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "block" },
  template: `
    <details class="group text-sm">
      <summary
        class="text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex cursor-pointer list-none items-center gap-2 rounded-md outline-none select-none focus-visible:ring-3 [&::-webkit-details-marker]:hidden"
      >
        @if (active()) {
          <hlm-spinner class="text-[16px]" aria-hidden="true" />
        } @else {
          <ng-icon name="lucideSettings2" class="text-[16px]" aria-hidden="true" />
        }
        <span>{{ summary() }}</span>
        <ng-icon
          name="lucideChevronRight"
          class="text-[14px] transition-transform group-open:rotate-90"
          aria-hidden="true"
        />
      </summary>
      <div class="mt-2 flex flex-col gap-3">
        @for (part of parts(); track part.toolCallId) {
          <div class="bg-muted flex flex-col gap-2 rounded-xl p-3">
            <div class="flex items-center gap-2">
              <span class="font-mono text-xs">{{ name(part) }}</span>
              <span class="text-muted-foreground text-xs">{{ status(part) }}</span>
            </div>
            <pre class="max-h-56 overflow-auto font-mono text-xs whitespace-pre-wrap">{{
              json(part.input)
            }}</pre>
            @if (part.state === "output-available") {
              <pre
                class="border-border max-h-56 overflow-auto border-t pt-2 font-mono text-xs whitespace-pre-wrap"
                >{{ json(part.output) }}</pre>
            }
            @if (part.state === "output-error") {
              <p class="text-danger text-xs">{{ part.errorText }}</p>
            }
          </div>
        }
      </div>
    </details>
  `,
})
export class ToolCalls {
  readonly parts = input.required<ToolPart[]>();
  protected readonly active = computed(() => this.parts().find(running));
  protected readonly summary = computed(() => {
    const active = this.active();
    return active ? `Running ${getToolName(active)}…` : "Behind the scenes";
  });

  protected name(part: ToolPart): string {
    return getToolName(part);
  }

  protected status(part: ToolPart): string {
    if (running(part)) return "running";
    if (part.state === "output-error" || part.state === "output-denied") return "failed";
    return "done";
  }

  protected json(value: unknown): string {
    return value === undefined ? "…" : JSON.stringify(value, null, 2);
  }
}
