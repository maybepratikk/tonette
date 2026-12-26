import tailwindcss from "@tailwindcss/vite";

export default defineNuxtConfig({
  compatibilityDate: "2026-12-26",
  modules: ["tonette/nuxt"],
  devtools: { enabled: false },
  telemetry: false,
  // The shadcn-vue parts are imported where they're used.
  components: [{ path: "~/components", ignore: ["ui/**"] }],
  css: ["~/assets/css/main.css"],
  app: {
    head: {
      title: "Tonette in Nuxt",
      htmlAttrs: { lang: "en" },
      link: [{ rel: "icon", href: "data:," }],
    },
  },
  vite: {
    // Or it finds the site's, two folders up, and goes through all of the repo.
    css: { postcss: {} },
    plugins: [tailwindcss()],
  },
});
