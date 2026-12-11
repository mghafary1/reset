import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";

// Builds into the repo root, so GitHub Pages (main branch, / root) serves it with no extra setup.
export default defineConfig({
  plugins: [react()],
  base: "./",
  build: { outDir: resolve(__dirname, ".."), emptyOutDir: false, assetsDir: "assets" }
});
