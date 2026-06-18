import { defineConfig } from "vite";

// Relative base ('./') makes the build work under any GitHub Pages sub-path
// (https://<user>.github.io/<repo>/) without hard-coding the repo name.
// All runtime asset fetches use import.meta.env.BASE_URL so they resolve the same way.
export default defineConfig({
  base: "./",
  build: {
    target: "es2020",
    assetsInlineLimit: 0,
  },
});
