import { ChangeDetectionStrategy, Component, inject, output } from "@angular/core";
import { NgIcon, provideIcons } from "@ng-icons/core";
import { lucideMonitor, lucideMoon, lucideSquarePen, lucideSun } from "@ng-icons/lucide";
import { HlmButton } from "@spartan-ng/helm/button";
import { type ThemePreference, ThemeService } from "./theme.service";

@Component({
  selector: "app-header",
  imports: [HlmButton, NgIcon],
  providers: [provideIcons({ lucideMonitor, lucideMoon, lucideSquarePen, lucideSun })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class:
      "sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/70",
  },
  template: `
    <div class="flex min-w-0 flex-1 items-center gap-2.5">
      <span
        class="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground"
        aria-hidden="true"
        >O</span
      >
      <span class="truncate font-semibold tracking-tight">OpenUI + Angular</span>
    </div>
    <div
      class="flex items-center gap-0.5 rounded-lg border p-0.5"
      role="group"
      aria-label="Color theme"
    >
      @for (option of themes; track option.value) {
        <button
          hlmBtn
          variant="ghost"
          size="icon-sm"
          type="button"
          class="aria-pressed:bg-muted aria-pressed:text-foreground text-muted-foreground"
          [attr.aria-pressed]="theme.preference() === option.value"
          [attr.aria-label]="option.label"
          [attr.title]="option.label"
          (click)="theme.set(option.value)"
        >
          <ng-icon [name]="option.icon" />
        </button>
      }
    </div>
    <button hlmBtn variant="outline" size="sm" type="button" (click)="newChat.emit()">
      <ng-icon name="lucideSquarePen" data-icon="inline-start" />
      <span class="max-sm:sr-only">New chat</span>
    </button>
  `,
})
export class Header {
  readonly newChat = output();
  protected readonly theme = inject(ThemeService);
  protected readonly themes: { value: ThemePreference; label: string; icon: string }[] = [
    { value: "light", label: "Light theme", icon: "lucideSun" },
    { value: "dark", label: "Dark theme", icon: "lucideMoon" },
    { value: "system", label: "System theme", icon: "lucideMonitor" },
  ];
}
