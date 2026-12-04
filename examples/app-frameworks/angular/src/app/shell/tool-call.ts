import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { NgIcon, provideIcons } from "@ng-icons/core";
import {
  lucideChevronRight,
  lucideCircleCheck,
  lucideCircleX,
  lucideWrench,
} from "@ng-icons/lucide";
import { HlmSpinner } from "@spartan-ng/helm/spinner";
import { type DynamicToolUIPart, type ToolUIPart, getToolName } from "ai";

/** One tool call: its name and status, with the input and output JSON in a disclosure. */
@Component({
  selector: "app-tool-call",
  imports: [NgIcon, HlmSpinner],
  providers: [provideIcons({ lucideChevronRight, lucideCircleCheck, lucideCircleX, lucideWrench })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "block" },
  template: `
    <details class="group bg-muted/40 rounded-lg border text-sm">
      <summary
        class="focus-visible:ring-ring/50 flex cursor-pointer list-none items-center gap-2 rounded-lg px-3 py-2 outline-none select-none focus-visible:ring-3 [&::-webkit-details-marker]:hidden"
      >
        <ng-icon name="lucideWrench" class="text-muted-foreground" aria-hidden="true" />
        <span class="font-mono text-xs">{{ name() }}</span>
        <span class="text-muted-foreground text-xs">{{ statusLabel() }}</span>
        <span class="ms-auto flex items-center gap-2">
          @switch (status()) {
            @case ("running") {
              <hlm-spinner aria-label="Running" class="text-muted-foreground" />
            }
            @case ("error") {
              <ng-icon name="lucideCircleX" class="text-destructive" aria-label="Failed" />
            }
            @default {
              <ng-icon
                name="lucideCircleCheck"
                class="text-emerald-600 dark:text-emerald-400"
                aria-label="Done"
              />
            }
          }
          <ng-icon
            name="lucideChevronRight"
            class="text-muted-foreground transition-transform group-open:rotate-90"
            aria-hidden="true"
          />
        </span>
      </summary>
      <div class="grid gap-2 border-t px-3 py-2">
        <div>
          <div class="text-muted-foreground mb-1 text-xs font-medium">Input</div>
          <pre
            class="bg-background max-h-56 overflow-auto rounded-md border p-2 font-mono text-xs"
            >{{ json(part().input) }}</pre>
        </div>
        @if (part().state === "output-available") {
          <div>
            <div class="text-muted-foreground mb-1 text-xs font-medium">Output</div>
            <pre
              class="bg-background max-h-56 overflow-auto rounded-md border p-2 font-mono text-xs"
              >{{ json(part().output) }}</pre>
          </div>
        }
        @if (part().state === "output-error") {
          <p class="text-destructive text-xs">{{ part().errorText }}</p>
        }
      </div>
    </details>
  `,
})
export class ToolCall {
  readonly part = input.required<ToolUIPart | DynamicToolUIPart>();
  protected readonly name = computed(() => getToolName(this.part()));
  protected readonly status = computed(() => {
    const state = this.part().state;
    if (state === "output-available") return "done";
    if (state === "output-error" || state === "output-denied") return "error";
    return "running";
  });
  protected readonly statusLabel = computed(
    () => ({ running: "Running…", done: "Done", error: "Failed" })[this.status()],
  );

  protected json(value: unknown): string {
    return value === undefined ? "…" : JSON.stringify(value, null, 2);
  }
}
