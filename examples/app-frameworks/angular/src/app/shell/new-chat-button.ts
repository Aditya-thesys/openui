import { ChangeDetectionStrategy, Component, output } from "@angular/core";
import { NgIcon, provideIcons } from "@ng-icons/core";
import { lucideSquarePen } from "@ng-icons/lucide";

/** The round ink "New chat" button of the left rail and the mobile top bar. */
@Component({
  selector: "app-new-chat-button",
  imports: [NgIcon],
  providers: [provideIcons({ lucideSquarePen })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="bg-ink text-ink-foreground focus-visible:ring-ring grid size-8 place-items-center rounded-full outline-none hover:opacity-85 focus-visible:ring-3"
      aria-label="New chat"
      title="New chat"
      (click)="pressed.emit()"
    >
      <ng-icon name="lucideSquarePen" class="text-[15px]" aria-hidden="true" />
    </button>
  `,
})
export class NewChatButton {
  readonly pressed = output();
}
