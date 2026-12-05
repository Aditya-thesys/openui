import { ChangeDetectionStrategy, Component, output } from "@angular/core";
import { NgIcon, provideIcons } from "@ng-icons/core";
import { lucideLightbulb } from "@ng-icons/lucide";

export interface Starter {
  label: string;
  prompt: string;
}

export const STARTERS: Starter[] = [
  {
    label: "Quarterly revenue dashboard",
    prompt:
      "Build a quarterly revenue dashboard for a SaaS company: KPI stats, a revenue chart by quarter and a table of the top regions.",
  },
  {
    label: "Beta sign-up form",
    prompt:
      "Create a sign-up form for our beta program with name, email, role and what they want to build. Validate the required fields.",
  },
  {
    label: "Weather in Tokyo",
    prompt: "What's the weather in Tokyo right now?",
  },
  {
    label: "Compare Svelte, Vue and Angular",
    prompt: "Compare Svelte, Vue and Angular for a new web app.",
  },
];

/** Starter prompts as chips above the composer of an empty chat. */
@Component({
  selector: "app-starters",
  imports: [NgIcon],
  providers: [provideIcons({ lucideLightbulb })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul class="flex flex-wrap gap-2" aria-label="Starter prompts">
      @for (starter of starters; track starter.label) {
        <li>
          <button
            type="button"
            class="border-input bg-background hover:bg-muted focus-visible:ring-ring flex items-center gap-1.5 rounded-[10px] border px-2.5 py-2 text-sm outline-none focus-visible:ring-3"
            (click)="pick.emit(starter.prompt)"
          >
            <ng-icon name="lucideLightbulb" class="text-[14px]" aria-hidden="true" />
            {{ starter.label }}
          </button>
        </li>
      }
    </ul>
  `,
})
export class Starters {
  readonly pick = output<string>();
  protected readonly starters = STARTERS;
}
