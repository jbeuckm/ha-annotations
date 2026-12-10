import { defineConfig } from "vitest/config";

export default defineConfig({
  build: {
    outDir: "custom_components/household_activity/frontend",
    emptyOutDir: false,
    sourcemap: false,
    lib: {
      entry: "src/index.ts",
      formats: ["es"],
      fileName: () => "household-activity.js",
    },
  },
  test: {
    environment: "happy-dom",
    globals: true,
    include: ["src/**/*.spec.ts"],
  },
});
