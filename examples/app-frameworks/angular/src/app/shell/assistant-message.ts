import { ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import { type ActionEvent, Renderer } from "@openuidev/angular-lang";
import type { DynamicToolUIPart, ToolUIPart } from "ai";
import { library } from "../openui/library";
import { ToolCalls } from "./tool-calls";
import { Working } from "./working";

/**
 * An assistant turn: its tool calls, then the OpenUI Lang text rendered as components.
 * The AI SDK updates a streaming message in place, so the parent passes fresh values (text and
 * copies of the tool parts) on every update instead of the message object.
 */
@Component({
  selector: "app-assistant-message",
  imports: [Renderer, ToolCalls, Working],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "flex min-w-0 flex-col gap-4", "[attr.aria-busy]": "streaming()" },
  template: `
    @if (tools().length) {
      <app-tool-calls [parts]="tools()" />
    }
    @if (text()) {
      <div class="min-w-0" data-testid="assistant-ui">
        <openui-renderer
          [response]="text()"
          [library]="library"
          [isStreaming]="streaming()"
          (action)="action.emit($event)"
        />
      </div>
    } @else if (streaming() && !toolRunning()) {
      <app-working />
    }
  `,
})
export class AssistantMessage {
  /** The OpenUI Lang program streamed so far (the message's text parts). */
  readonly text = input("");
  readonly tools = input<(ToolUIPart | DynamicToolUIPart)[]>([]);
  readonly streaming = input(false);
  readonly action = output<ActionEvent>();
  protected readonly library = library;
  /** A running tool shows its own spinner in the tool row. */
  protected readonly toolRunning = computed(() =>
    this.tools().some((part) => part.state !== "output-available" && part.state !== "output-error"),
  );
}
