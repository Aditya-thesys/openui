import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  computed,
  effect,
  viewChild,
} from "@angular/core";
import { Chat } from "@ai-sdk/angular";
import { NgIcon, provideIcons } from "@ng-icons/core";
import { lucideCircleAlert, lucideRotateCw } from "@ng-icons/lucide";
import type { ActionEvent } from "@openuidev/angular-lang";
import { HlmAlertImports } from "@spartan-ng/helm/alert";
import { HlmButton } from "@spartan-ng/helm/button";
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
import { Header } from "./shell/header";
import { loadMessages, saveMessages } from "./shell/storage";
import { Welcome } from "./shell/welcome";

@Component({
  selector: "app-root",
  imports: [AssistantMessage, Composer, Header, HlmAlertImports, HlmButton, NgIcon, Welcome],
  providers: [provideIcons({ lucideCircleAlert, lucideRotateCw })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "flex h-dvh flex-col bg-background text-foreground" },
  template: `
    <app-header (newChat)="newChat()" />

    <main #scroller class="flex min-h-0 flex-1 flex-col overflow-y-auto" (scroll)="onScroll()">
      <div class="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6">
        @if (!chat.messages.length) {
          <app-welcome (pick)="send($event)" />
        }
        @for (message of chat.messages; track message.id; let last = $last) {
          @if (message.role === "user") {
            <div class="flex justify-end" data-role="user">
              <div
                class="bg-primary text-primary-foreground max-w-[85%] rounded-2xl rounded-br-md px-4 py-2.5 text-sm break-words whitespace-pre-wrap"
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
        @if (chat.status === "submitted" && lastIsUser()) {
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
        @if (chat.error) {
          <div hlmAlert variant="destructive" data-testid="chat-error">
            <ng-icon name="lucideCircleAlert" aria-hidden="true" />
            <h4 hlmAlertTitle>Something went wrong</h4>
            <p hlmAlertDescription class="break-words">{{ errorText() }}</p>
            <div hlmAlertAction>
              <button hlmBtn variant="outline" size="sm" type="button" (click)="retry()">
                <ng-icon name="lucideRotateCw" data-icon="inline-start" />
                Retry
              </button>
            </div>
          </div>
        }
      </div>
    </main>

    <div class="shrink-0 px-4 pt-2 pb-4">
      <div class="mx-auto w-full max-w-3xl">
        <app-composer [busy]="busy()" (send)="send($event)" (stop)="chat.stop()" />
        <p class="text-muted-foreground mt-2 text-center text-xs">
          Generated UI can be wrong. Check important information.
        </p>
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
