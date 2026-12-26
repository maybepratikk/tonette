import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import vue from "@vitejs/plugin-vue";
import { tonette } from "tonette/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [vue(), tailwindcss(), tonette()],
  // Or it finds the site's, two folders up, and goes through all of the repo.
  css: { postcss: {} },
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
});
