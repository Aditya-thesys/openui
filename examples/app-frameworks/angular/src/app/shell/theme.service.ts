import { DOCUMENT, Injectable, computed, effect, inject, signal } from "@angular/core";

export type ThemePreference = "light" | "dark" | "system";

const STORAGE_KEY = "openui-angular-theme";

/**
 * Light / dark / system theme. Toggles the `.dark` class on <html>; index.html applies the saved
 * preference before the first paint so there is no flash.
 */
@Injectable({ providedIn: "root" })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly media = this.document.defaultView?.matchMedia("(prefers-color-scheme: dark)");
  private readonly systemDark = signal(this.media?.matches ?? false);

  readonly preference = signal<ThemePreference>(readPreference());
  readonly resolved = computed<"light" | "dark">(() => {
    const preference = this.preference();
    if (preference === "system") return this.systemDark() ? "dark" : "light";
    return preference;
  });

  constructor() {
    this.media?.addEventListener("change", (event) => this.systemDark.set(event.matches));
    effect(() => {
      this.document.documentElement.classList.toggle("dark", this.resolved() === "dark");
    });
  }

  set(preference: ThemePreference): void {
    this.preference.set(preference);
    try {
      localStorage.setItem(STORAGE_KEY, preference);
    } catch {
      // Storage can be unavailable (private mode); the choice still applies to this page.
    }
  }
}

function readPreference(): ThemePreference {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark" || saved === "system") return saved;
  } catch {
    // Fall through to the system preference.
  }
  return "system";
}
