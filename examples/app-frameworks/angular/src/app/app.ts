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
import { lucideSquarePen } from "@ng-icons/lucide";
import { type ActionEvent, Renderer } from "@openuidev/angular-lang";
import { HlmAlertImports } from "@spartan-ng/helm/alert";
import { HlmButton } from "@spartan-ng/helm/button";
import { HlmSpinner } from "@spartan-ng/helm/spinner";
import { DefaultChatTransport, type UIMessage } from "ai";
import { library } from "./openui/library";
import { displayText, runChatAction } from "./shell/actions";
import { Composer } from "./shell/composer";

@Component({
  selector: "app-root",
  imports: [Composer, HlmAlertImports, HlmButton, HlmSpinner, NgIcon, Renderer],
  providers: [provideIcons({ lucideSquarePen })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "flex h-dvh flex-col" },
  template: `
    <header class="flex items-center gap-2 border-b px-4 py-2">
      <h1 class="flex-1 font-semibold">OpenUI + Angular</h1>
      <button hlmBtn variant="ghost" size="icon" aria-label="New chat" (click)="newChat()">
        <ng-icon name="lucideSquarePen" />
      </button>
    </header>

    <main #scroller class="flex-1 overflow-y-auto">
      <div class="mx-auto flex max-w-3xl flex-col gap-6 p-4">
        @for (message of chat.messages; track message.id; let last = $last) {
          @if (message.role === "user") {
            <div
              class="bg-primary text-primary-foreground max-w-[80%] self-end rounded-2xl px-4 py-2 whitespace-pre-wrap"
              [textContent]="displayText(textOf(message))"
            ></div>
          } @else {
            <openui-renderer
              [response]="textOf(message)"
              [library]="library"
              [isStreaming]="last && busy()"
              (action)="onAction($event)"
            />
          }
        }
        @if (busy() && (chat.messages.at(-1)?.role === "user" || !textOf(chat.messages.at(-1)))) {
          <div class="text-muted-foreground flex items-center gap-2">
            <hlm-spinner /> Thinking...
          </div>
        }
        @if (chat.error) {
          <div hlmAlert variant="destructive">
            <p hlmAlertTitle>{{ errorText() }}</p>
            <button hlmBtn variant="outline" size="sm" class="mt-2 w-fit" (click)="retry()">
              Retry
            </button>
          </div>
        }
      </div>
    </main>

    <div class="mx-auto w-full max-w-3xl p-4">
      <app-composer [busy]="busy()" (send)="send($event)" (stop)="chat.stop()" />
    </div>
  `,
})
export class App {
  readonly chat = new Chat<UIMessage>({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
  });
  protected readonly library = library;
  protected readonly displayText = displayText;
  protected readonly busy = computed(
    () => this.chat.status === "submitted" || this.chat.status === "streaming",
  );
  // The server answers errors as JSON { error }.
  protected readonly errorText = computed(() => {
    const message = this.chat.error?.message ?? "";
    return message.startsWith("{") ? JSON.parse(message).error : message;
  });
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>("scroller");

  constructor() {
    // Follow the stream.
    effect(() => {
      void this.chat.messages;
      const element = this.scroller().nativeElement;
      queueMicrotask(() => (element.scrollTop = element.scrollHeight));
    });
  }

  protected textOf(message?: UIMessage): string {
    return message?.parts.map((part) => (part.type === "text" ? part.text : "")).join("") ?? "";
  }

  protected send(text: string): void {
    if (!this.busy()) void this.chat.sendMessage({ text });
  }

  protected onAction(event: ActionEvent): void {
    runChatAction(event, (text) => this.send(text));
  }

  protected retry(): void {
    this.chat.clearError();
    void this.chat.regenerate();
  }

  protected newChat(): void {
    void this.chat.stop();
    this.chat.clearError();
    this.chat.messages = [];
  }
}
