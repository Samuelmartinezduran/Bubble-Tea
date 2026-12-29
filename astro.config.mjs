import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://bubbletea.samuelmartinez.dev",
  trailingSlash: "always",
  devToolbar: { enabled: false },
  // Nada incrustado en el HTML: la CSP de vercel.json solo admite archivos propios.
  build: { inlineStylesheets: "never" },
  vite: { build: { assetsInlineLimit: 0 } },
});
