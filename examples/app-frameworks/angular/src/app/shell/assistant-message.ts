import { ChangeDetectionStrategy, Component, computed, input, output } from "@angular/core";
import { type ActionEvent, Renderer } from "@openuidev/angular-lang";
import type { DynamicToolUIPart, ToolUIPart } from "ai";
import { library } from "../openui/library";
import { ToolCall } from "./tool-call";

/**
 * An assistant turn: its tool calls, then the OpenUI Lang text rendered as components.
 * The AI SDK updates a streaming message in place, so the parent passes fresh values (text and
 * copies of the tool parts) on every update instead of the message object.
 */
@Component({
  selector: "app-assistant-message",
  imports: [Renderer, ToolCall],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "flex min-w-0 flex-col gap-3", "[attr.aria-busy]": "streaming()" },
  template: `
    @if (tools().length) {
      <div class="flex flex-col gap-2">
        @for (part of tools(); track part.toolCallId) {
          <app-tool-call [part]="part" />
        }
      </div>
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
    }
    @if (thinking()) {
      <div class="text-muted-foreground flex items-center gap-2 text-sm" role="status">
        <span class="flex gap-1" aria-hidden="true">
          <span class="bg-muted-foreground/60 size-1.5 animate-bounce rounded-full"></span>
          <span
            class="bg-muted-foreground/60 size-1.5 animate-bounce rounded-full [animation-delay:150ms]"
          ></span>
          <span
            class="bg-muted-foreground/60 size-1.5 animate-bounce rounded-full [animation-delay:300ms]"
          ></span>
        </span>
        Thinking…
      </div>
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

  /** Before the first token (and while a tool runs without output yet) show a subtle indicator. */
  protected readonly thinking = computed(
    () =>
      this.streaming() &&
      !this.text().trim() &&
      this.tools().every((part) => part.state === "output-available"),
  );
}
