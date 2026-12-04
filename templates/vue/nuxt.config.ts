import tailwindcss from "@tailwindcss/vite";

export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",
  // A client-rendered chat: no SSR, so the theme script below runs before the first paint.
  ssr: false,
  devtools: { enabled: false },
  css: ["~/assets/css/main.css"],
  components: false,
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
  vite: {
    plugins: [tailwindcss()],
  },
});
