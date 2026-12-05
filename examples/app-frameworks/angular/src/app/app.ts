import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  effect,
  signal,
  viewChild,
} from "@angular/core";
import { NgIcon, provideIcons } from "@ng-icons/core";
import { lucideSquarePen } from "@ng-icons/lucide";
import { type ActionEvent, Renderer } from "@openuidev/angular-lang";
import { HlmAlertImports } from "@spartan-ng/helm/alert";
import { HlmButton } from "@spartan-ng/helm/button";
import { HlmSpinner } from "@spartan-ng/helm/spinner";
import { library } from "./openui/library";
import { displayText, runChatAction } from "./shell/actions";
import { Composer } from "./shell/composer";
import { type ChatMessage, streamChat } from "./shell/stream";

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
        @for (message of messages(); track message.id; let last = $last) {
          @if (message.role === "user") {
            <div
              class="bg-primary text-primary-foreground max-w-[80%] self-end rounded-2xl px-4 py-2 whitespace-pre-wrap"
              [textContent]="displayText(message.content)"
            ></div>
          } @else {
            <openui-renderer
              [response]="message.content"
              [library]="library"
              [isStreaming]="last && busy()"
              (action)="onAction($event)"
            />
          }
        }
        @if (busy() && !messages().at(-1)?.content) {
          <div class="text-muted-foreground flex items-center gap-2">
            <hlm-spinner /> Thinking...
          </div>
        }
        @if (error() && !busy()) {
          <div hlmAlert variant="destructive">
            <p hlmAlertTitle>{{ error() }}</p>
            <button hlmBtn variant="outline" size="sm" class="mt-2 w-fit" (click)="retry()">
              Retry
            </button>
          </div>
        }
      </div>
    </main>

    <div class="mx-auto w-full max-w-3xl p-4">
      <app-composer [busy]="busy()" (send)="send($event)" (stop)="stop()" />
    </div>
  `,
})
export class App {
  protected readonly messages = signal<ChatMessage[]>([]);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | undefined>(undefined);
  protected readonly library = library;
  protected readonly displayText = displayText;
  private controller?: AbortController;
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>("scroller");

  constructor() {
    // Follow the stream.
    effect(() => {
      void this.messages();
      const element = this.scroller().nativeElement;
      queueMicrotask(() => (element.scrollTop = element.scrollHeight));
    });
  }

  // Streams the answer to the thread into a new assistant message.
  private async run(): Promise<void> {
    const thread = this.messages();
    const controller = (this.controller = new AbortController());
    const id = crypto.randomUUID();
    let content = "";
    this.busy.set(true);
    this.error.set(undefined);
    this.messages.set([...thread, { id, role: "assistant", content }]);
    const update = (messages: ChatMessage[]) =>
      content
        ? messages.map((message) => (message.id === id ? { ...message, content } : message))
        : messages.filter((message) => message.id !== id);
    try {
      for await (const text of streamChat(thread, controller.signal)) {
        content += text;
        this.messages.update(update);
      }
    } catch (err) {
      if (!controller.signal.aborted)
        this.error.set(err instanceof Error ? err.message : String(err));
    } finally {
      this.messages.update(update);
      this.busy.set(false);
    }
  }

  protected send(text: string): void {
    if (this.busy()) return;
    this.messages.update((messages) => [
      ...messages,
      { id: crypto.randomUUID(), role: "user", content: text },
    ]);
    void this.run();
  }

  protected onAction(event: ActionEvent): void {
    runChatAction(event, (text) => this.send(text));
  }

  protected stop(): void {
    this.controller?.abort();
  }

  protected retry(): void {
    if (this.messages().at(-1)?.role === "assistant") this.messages.update((m) => m.slice(0, -1));
    void this.run();
  }

  protected newChat(): void {
    this.stop();
    this.error.set(undefined);
    this.messages.set([]);
  }
}
