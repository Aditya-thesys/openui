import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  computed,
  effect,
  viewChild,
} from "@angular/core";
import { Chat } from "@ai-sdk/angular";
import type { ActionEvent } from "@openuidev/angular-lang";
import {
  DefaultChatTransport,
  type DynamicToolUIPart,
  type ToolUIPart,
  type UIMessage,
  isToolUIPart,
} from "ai";
import { displayText, runChatAction } from "./shell/actions";
import { AssistantMessage } from "./shell/assistant-message";
import { Composer } from "./shell/composer";
import { NewChatButton } from "./shell/new-chat-button";
import { Starters } from "./shell/starters";
import { loadMessages, saveMessages } from "./shell/storage";
import { ThemeToggle } from "./shell/theme-toggle";
import { Working } from "./shell/working";

/**
 * The chat shell: a left rail (New chat, theme) beside a rounded panel with the thread title, the
 * 728px message column and the pill composer. On phones the rail becomes a top bar.
 */
@Component({
  selector: "app-root",
  imports: [AssistantMessage, Composer, NewChatButton, Starters, ThemeToggle, Working],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "flex h-dvh bg-app text-foreground" },
  template: `
    <nav class="hidden w-16 shrink-0 flex-col items-center gap-3 pt-4 sm:flex" aria-label="Chat">
      <app-new-chat-button (pressed)="newChat()" />
      <app-theme-toggle />
    </nav>

    <div
      class="bg-background flex min-w-0 flex-1 flex-col overflow-hidden sm:my-1 sm:me-1 sm:rounded-2xl"
    >
      <header class="flex h-14 shrink-0 items-center gap-2 px-4">
        <span class="flex-1 truncate sm:hidden">OpenUI + Angular</span>
        <h1 class="hidden flex-1 truncate px-12 text-center text-sm sm:block">{{ title() }}</h1>
        <div class="flex items-center gap-2 sm:hidden">
          <app-theme-toggle />
          <app-new-chat-button (pressed)="newChat()" />
        </div>
      </header>

      <main #scroller class="flex min-h-0 flex-1 flex-col overflow-y-auto" (scroll)="onScroll()">
        <div class="mx-auto flex w-full max-w-[760px] flex-1 flex-col gap-10 px-4 pt-2 pb-10">
          @if (!chat.messages.length) {
            <div class="flex flex-1 flex-col items-center justify-center gap-2 text-center">
              <p class="text-2xl font-semibold">OpenUI + Angular</p>
              <p class="text-muted-foreground">
                Answers stream in as interactive UI: charts, tables, forms and more.
              </p>
            </div>
          }
          @for (message of chat.messages; track message.id; let last = $last) {
            @if (message.role === "user") {
              <div class="flex justify-end" data-role="user">
                <div
                  class="bg-ink text-ink-foreground max-w-[75%] rounded-[20px] px-4 py-2 text-sm leading-[21px] break-words whitespace-pre-wrap"
                  [textContent]="userText(message)"
                ></div>
              </div>
            } @else {
              <app-assistant-message
                data-role="assistant"
                [text]="textOf(message)"
                [tools]="toolsOf(message)"
                [streaming]="last && busy()"
                (action)="onAction($event)"
              />
            }
          }
          @if (busy() && lastIsUser()) {
            <app-working />
          }
          @if (chat.error) {
            <div
              class="bg-destructive/12 text-danger flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl px-4 py-3 text-sm"
              role="alert"
              data-testid="chat-error"
            >
              <span class="min-w-0 flex-1 break-words">{{ errorText() }}</span>
              <button
                type="button"
                class="focus-visible:ring-ring shrink-0 rounded-md font-medium underline underline-offset-4 outline-none focus-visible:ring-3"
                (click)="retry()"
              >
                Retry
              </button>
            </div>
          }
        </div>
      </main>

      <div class="shrink-0 px-4 pb-4 sm:pb-5">
        <div class="mx-auto flex w-full max-w-[728px] flex-col gap-3">
          @if (!chat.messages.length) {
            <app-starters (pick)="send($event)" />
          }
          <app-composer [busy]="busy()" (send)="send($event)" (stop)="chat.stop()" />
        </div>
      </div>
    </div>
  `,
})
export class App {
  readonly chat = new Chat<UIMessage>({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
    messages: loadMessages(),
  });
  protected readonly busy = computed(
    () => this.chat.status === "submitted" || this.chat.status === "streaming",
  );
  protected readonly lastIsUser = computed(() => this.chat.messages.at(-1)?.role === "user");
  /** The thread title: the first user message. */
  protected readonly title = computed(() => {
    const first = this.chat.messages.find((message) => message.role === "user");
    return first ? this.userText(first) : "";
  });
  /** The server answers errors as JSON ({ error }); show its message, not the raw body. */
  protected readonly errorText = computed(() => {
    const message = this.chat.error?.message ?? "";
    try {
      const parsed: unknown = JSON.parse(message);
      if (parsed && typeof parsed === "object" && "error" in parsed) return String(parsed.error);
    } catch {
      // Not JSON: a stream error carries the provider's message as text.
    }
    return message || "The request failed.";
  });

  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>("scroller");
  private readonly composer = viewChild.required(Composer);
  private stickToBottom = true;

  constructor() {
    // Persist finished turns; keep following the stream while the user is at the bottom.
    effect(() => {
      const messages = this.chat.messages;
      if (!this.busy()) saveMessages(messages);
    });
    effect(() => {
      void this.chat.messages;
      void this.chat.status;
      if (this.stickToBottom) queueMicrotask(() => this.scrollToBottom());
    });
  }

  /** The OpenUI Lang program of an assistant message (one text part per step). */
  protected textOf(message: UIMessage): string {
    return message.parts
      .map((part) => (part.type === "text" ? part.text : ""))
      .filter(Boolean)
      .join("\n");
  }

  protected toolsOf(message: UIMessage): (ToolUIPart | DynamicToolUIPart)[] {
    return message.parts
      .filter((part): part is ToolUIPart | DynamicToolUIPart => isToolUIPart(part))
      .map((part) => ({ ...part }));
  }

  protected userText(message: UIMessage): string {
    return displayText(this.textOf(message)) || "Submitted the form";
  }

  protected send(text: string): void {
    if (this.busy()) return;
    this.stickToBottom = true;
    void this.chat.sendMessage({ text });
  }

  protected onAction(event: ActionEvent): void {
    if (this.busy()) return;
    runChatAction(event, (text) => this.send(text));
  }

  protected retry(): void {
    this.chat.clearError();
    void this.chat.regenerate();
  }

  protected newChat(): void {
    if (this.busy()) void this.chat.stop();
    this.chat.clearError();
    this.chat.messages = [];
    this.composer().focus();
  }

  protected onScroll(): void {
    const element = this.scroller().nativeElement;
    this.stickToBottom = element.scrollHeight - element.scrollTop - element.clientHeight < 80;
  }

  private scrollToBottom(): void {
    const element = this.scroller().nativeElement;
    element.scrollTop = element.scrollHeight;
  }
}
