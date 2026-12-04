import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";

// Until @openuidev/vue-lang 1.3.0 is on npm, the example links the workspace packages. Bundle them
// (instead of loading their files from outside this folder) so they resolve this app's own `vue`
// and `zod`, and the browser never loads two copies of Vue.
const openuiDeps = ["@openuidev/lang-core", "@openuidev/vue-lang"];
// The linked packages would otherwise find the workspace's own zod and vue (types included).
const local = (pkg: string) => fileURLToPath(new URL(`./node_modules/${pkg}`, import.meta.url));

export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",
  // A client-rendered chat: no SSR, so the theme script below runs before the first paint.
  ssr: false,
  devtools: { enabled: false },
  css: ["~/assets/css/main.css"],
  components: false,
  alias: { zod: local("zod") },
  app: {
    head: {
      title: "OpenUI + Vue",
      htmlAttrs: { lang: "en" },
      meta: [{ name: "viewport", content: "width=device-width, initial-scale=1" }],
      link: [{ rel: "icon", type: "image/svg+xml", href: "/favicon.svg" }],
      script: [
        {
          // Apply the saved theme before Vue mounts, so a dark page never flashes white.
          innerHTML: `(function(){try{var t=localStorage.getItem("openui-vue:theme");var d=t==="dark"||((!t||t==="system")&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);}catch(e){}})();`,
        },
      ],
    },
  },
  nitro: {
    externals: { inline: openuiDeps },
  },
  vite: {
    plugins: [tailwindcss()],
    resolve: { dedupe: ["vue", "zod"] },
    optimizeDeps: { include: ["@openuidev/vue-lang", "@openuidev/lang-core"] },
  },
});
