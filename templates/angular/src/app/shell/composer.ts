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
import { lucideArrowUp, lucideSquare } from "@ng-icons/lucide";
import { HlmButton } from "@spartan-ng/helm/button";

@Component({
  selector: "app-composer",
  imports: [HlmButton, NgIcon],
  providers: [provideIcons({ lucideArrowUp, lucideSquare })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "block" },
  template: `
    <form
      class="bg-card focus-within:border-ring focus-within:ring-ring/50 flex items-end gap-2 rounded-2xl border p-2 shadow-sm transition-shadow focus-within:ring-3"
      (submit)="$event.preventDefault(); submit()"
    >
      <label for="composer-input" class="sr-only">Message</label>
      <textarea
        #textarea
        id="composer-input"
        rows="1"
        class="placeholder:text-muted-foreground max-h-48 min-h-9 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm outline-none"
        placeholder="Ask anything…"
        [value]="text()"
        (input)="onInput($event)"
        (keydown.enter)="onEnter($any($event))"
      ></textarea>
      @if (busy()) {
        <button
          hlmBtn
          size="icon"
          variant="secondary"
          type="button"
          class="size-9 shrink-0 rounded-xl"
          aria-label="Stop generating"
          title="Stop"
          (click)="stop.emit()"
        >
          <ng-icon name="lucideSquare" class="fill-current" />
        </button>
      } @else {
        <button
          hlmBtn
          size="icon"
          type="submit"
          class="size-9 shrink-0 rounded-xl"
          aria-label="Send message"
          title="Send"
          [disabled]="empty()"
        >
          <ng-icon name="lucideArrowUp" />
        </button>
      }
    </form>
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
