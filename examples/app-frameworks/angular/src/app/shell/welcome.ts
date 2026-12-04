import { ChangeDetectionStrategy, Component, output } from "@angular/core";
import { NgIcon, provideIcons } from "@ng-icons/core";
import {
  lucideChartColumn,
  lucideClipboardList,
  lucideCloudSun,
  lucideLayers,
} from "@ng-icons/lucide";

export interface Starter {
  title: string;
  description: string;
  prompt: string;
  icon: string;
}

export const STARTERS: Starter[] = [
  {
    title: "Quarterly revenue dashboard",
    description: "Stats, a chart and a table",
    prompt:
      "Build a quarterly revenue dashboard for a SaaS company: KPI stats, a revenue chart by quarter and a table of the top regions.",
    icon: "lucideChartColumn",
  },
  {
    title: "Beta sign-up form",
    description: "A form with validation",
    prompt:
      "Create a sign-up form for our beta program with name, email, role and what they want to build. Validate the required fields.",
    icon: "lucideClipboardList",
  },
  {
    title: "Weather in Tokyo",
    description: "Calls a tool, then shows the result",
    prompt: "What's the weather in Tokyo right now?",
    icon: "lucideCloudSun",
  },
  {
    title: "Compare Svelte, Vue and Angular",
    description: "Cards, a table and follow-ups",
    prompt: "Compare Svelte, Vue and Angular for a new web app.",
    icon: "lucideLayers",
  },
];

@Component({
  selector: "app-welcome",
  imports: [NgIcon],
  providers: [
    provideIcons({ lucideChartColumn, lucideClipboardList, lucideCloudSun, lucideLayers }),
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "flex flex-1 flex-col justify-center gap-8 py-10" },
  template: `
    <div class="space-y-2 text-center">
      <h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">What can I build for you?</h1>
      <p class="text-muted-foreground text-sm sm:text-base">
        Answers stream in as interactive UI: charts, tables, forms and more.
      </p>
    </div>
    <ul class="grid gap-3 sm:grid-cols-2" aria-label="Starter prompts">
      @for (starter of starters; track starter.title) {
        <li>
          <button
            type="button"
            class="group bg-card hover:bg-muted/60 focus-visible:ring-ring/50 flex h-full w-full items-start gap-3 rounded-xl border p-4 text-start shadow-xs transition-colors outline-none focus-visible:ring-3"
            (click)="pick.emit(starter.prompt)"
          >
            <span
              class="bg-muted text-foreground grid size-9 shrink-0 place-items-center rounded-lg"
              aria-hidden="true"
            >
              <ng-icon [name]="starter.icon" class="text-[18px]" />
            </span>
            <span class="min-w-0">
              <span class="block text-sm font-medium">{{ starter.title }}</span>
              <span class="text-muted-foreground block text-xs">{{ starter.description }}</span>
            </span>
          </button>
        </li>
      }
    </ul>
  `,
})
export class Welcome {
  readonly pick = output<string>();
  protected readonly starters = STARTERS;
}
