import { onBeforeUnmount, onMounted, ref, watch } from "vue";

export type ThemePreference = "light" | "dark" | "system";

const STORAGE_KEY = "openui-vue:theme";

/** Light, dark or system theme: the `dark` class on <html>, saved per browser. */
export function useTheme() {
  const preference = ref<ThemePreference>("system");
  const media = typeof window === "undefined" ? null : matchMedia("(prefers-color-scheme: dark)");

  const apply = () => {
    const dark = preference.value === "dark" || (preference.value === "system" && !!media?.matches);
    document.documentElement.classList.toggle("dark", dark);
  };

  onMounted(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "light" || saved === "dark" || saved === "system") preference.value = saved;
    } catch {
      // No storage: follow the system.
    }
    apply();
    media?.addEventListener("change", apply);
  });
  onBeforeUnmount(() => media?.removeEventListener("change", apply));

  watch(preference, (value) => {
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // No storage: the choice lasts for this page only.
    }
    apply();
  });

  return { preference };
}
