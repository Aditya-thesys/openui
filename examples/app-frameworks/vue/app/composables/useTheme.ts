import { onBeforeUnmount, onMounted, ref } from "vue";

const STORAGE_KEY = "openui-vue:theme";

/**
 * Light or dark: the `dark` class on <html>. Follows the system until the reader picks one, which
 * is saved per browser (the inline script in nuxt.config.ts applies it before the first paint).
 */
export function useTheme() {
  const isDark = ref(false);
  const media = typeof window === "undefined" ? null : matchMedia("(prefers-color-scheme: dark)");

  const apply = (dark: boolean) => {
    isDark.value = dark;
    document.documentElement.classList.toggle("dark", dark);
  };
  const saved = () => {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  };
  const followSystem = () => {
    const choice = saved();
    if (choice !== "light" && choice !== "dark") apply(!!media?.matches);
  };

  onMounted(() => {
    const choice = saved();
    apply(choice === "dark" || (choice !== "light" && !!media?.matches));
    media?.addEventListener("change", followSystem);
  });
  onBeforeUnmount(() => media?.removeEventListener("change", followSystem));

  function toggle() {
    apply(!isDark.value);
    try {
      localStorage.setItem(STORAGE_KEY, isDark.value ? "dark" : "light");
    } catch {
      // No storage: the choice lasts for this page only.
    }
  }

  return { isDark, toggle };
}
