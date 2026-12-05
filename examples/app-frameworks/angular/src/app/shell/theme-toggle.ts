import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { NgIcon, provideIcons } from "@ng-icons/core";
import { lucideMoon, lucideSun } from "@ng-icons/lucide";
import { HlmButton } from "@spartan-ng/helm/button";
import { ThemeService } from "./theme.service";

/** Switches between light and dark (the system theme applies until the first switch). */
@Component({
  selector: "app-theme-toggle",
  imports: [HlmButton, NgIcon],
  providers: [provideIcons({ lucideMoon, lucideSun })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      hlmBtn
      variant="ghost"
      size="icon"
      type="button"
      class="text-foreground hover:bg-muted size-8 rounded-full"
      [attr.aria-label]="label()"
      [attr.title]="label()"
      (click)="toggle()"
    >
      <ng-icon [name]="dark() ? 'lucideSun' : 'lucideMoon'" aria-hidden="true" />
    </button>
  `,
})
export class ThemeToggle {
  private readonly theme = inject(ThemeService);
  protected readonly dark = computed(() => this.theme.resolved() === "dark");
  protected readonly label = computed(() =>
    this.dark() ? "Switch to light theme" : "Switch to dark theme",
  );

  protected toggle(): void {
    this.theme.set(this.dark() ? "light" : "dark");
  }
}
