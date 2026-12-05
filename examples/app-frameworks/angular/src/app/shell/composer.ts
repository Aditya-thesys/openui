import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  computed,
  input,
  output,
  signal,
  viewChild,
} from "@angular/core";
import { NgIcon, provideIcons } from "@ng-icons/core";
import { lucideArrowUp } from "@ng-icons/lucide";

/** The pill composer: Enter sends, Shift+Enter adds a line; the send button turns into Stop. */
@Component({
  selector: "app-composer",
  imports: [NgIcon],
  providers: [provideIcons({ lucideArrowUp })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "block" },
  template: `
    <div
      class="bg-background flex min-h-14 items-center gap-2 rounded-[28px] border border-transparent py-[11px] ps-6 pe-3 shadow-(--composer-shadow)"
    >
      <label for="composer-input" class="sr-only">Message</label>
      <textarea
        #textarea
        id="composer-input"
        rows="1"
        class="placeholder:text-muted-foreground max-h-40 min-w-0 flex-1 resize-none bg-transparent text-[15px] leading-[22px] outline-none"
        placeholder="Ask anything..."
        [value]="text()"
        (input)="onInput($event)"
        (keydown.enter)="onEnter($any($event))"
      ></textarea>
      @if (busy()) {
        <button
          type="button"
          class="bg-ink text-ink-foreground focus-visible:ring-ring grid size-8 shrink-0 place-items-center rounded-full outline-none focus-visible:ring-3"
          aria-label="Stop generating"
          title="Stop"
          (click)="stop.emit()"
        >
          <span class="size-2.5 rounded-[2px] bg-current" aria-hidden="true"></span>
        </button>
      } @else {
        <button
          type="button"
          class="bg-ink text-ink-foreground focus-visible:ring-ring grid size-8 shrink-0 place-items-center rounded-full outline-none focus-visible:ring-3 disabled:cursor-default"
          aria-label="Send message"
          title="Send"
          [disabled]="empty()"
          (click)="submit()"
        >
          <ng-icon name="lucideArrowUp" class="text-[16px]" aria-hidden="true" />
        </button>
      }
    </div>
  `,
})
export class Composer {
  readonly busy = input(false);
  readonly send = output<string>();
  readonly stop = output();
  protected readonly text = signal("");
  protected readonly empty = computed(() => !this.text().trim());
  private readonly textarea = viewChild.required<ElementRef<HTMLTextAreaElement>>("textarea");

  focus(): void {
    this.textarea().nativeElement.focus();
  }

  protected onInput(event: Event): void {
    this.text.set((event.target as HTMLTextAreaElement).value);
    this.resize();
  }

  /** Enter sends, Shift+Enter (or IME composition) inserts a newline. */
  protected onEnter(event: KeyboardEvent): void {
    if (event.shiftKey || event.isComposing) return;
    event.preventDefault();
    this.submit();
  }

  protected submit(): void {
    const text = this.text().trim();
    if (!text || this.busy()) return;
    this.send.emit(text);
    this.text.set("");
    this.textarea().nativeElement.value = "";
    this.resize();
  }

  private resize(): void {
    const element = this.textarea().nativeElement;
    element.style.height = "auto";
    element.style.height = `${element.scrollHeight}px`;
  }
}
