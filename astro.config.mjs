// @ts-check
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://vertigo.com.br",
  // Mantém as URLs do WordPress (todas terminam em "/")
  trailingSlash: "always",
  build: { format: "directory" },
});
