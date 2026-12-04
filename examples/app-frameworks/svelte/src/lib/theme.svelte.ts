export type Theme = "light" | "dark" | "system";

const STORAGE_KEY = "openui-svelte:theme";
const media = () => window.matchMedia("(prefers-color-scheme: dark)");

function readTheme(): Theme {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    /* storage unavailable */
  }
  return "system";
}

function apply(theme: Theme) {
  const dark = theme === "dark" || (theme === "system" && media().matches);
  document.documentElement.classList.toggle("dark", dark);
}

let current = $state<Theme>(typeof window === "undefined" ? "system" : readTheme());

/** Light, dark or system theme: the `.dark` class on <html> (app.html applies it before first paint). */
export const theme = {
  get value() {
    return current;
  },
  set(next: Theme) {
    current = next;
    try {
      if (next === "system") localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage unavailable */
    }
    apply(next);
  },
  /** Follow OS changes while the theme is "system". Returns a cleanup function. */
  watchSystem() {
    const query = media();
    const onChange = () => current === "system" && apply("system");
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  },
};
