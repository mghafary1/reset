import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";

// Builds into ../life, so GitHub Pages serves it at /reset/life/ next to Reset.
// Same site as Reset, so the same sign-in carries over.
export default defineConfig({
  plugins: [react()],
  base: "./",
  build: { target: "es2022", outDir: resolve(__dirname, "../life"), emptyOutDir: true, assetsDir: "assets" }
});
