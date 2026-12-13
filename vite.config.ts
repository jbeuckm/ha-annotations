import { defineConfig } from "vitest/config";

export default defineConfig({
  build: {
    outDir: "custom_components/annotations/frontend",
    emptyOutDir: false,
    sourcemap: false,
    lib: {
      // Two modules that share nothing (no common chunk): the integration's
      // frontend, and the optional more-info button.
      entry: {
        annotations: "src/index.ts",
        "annotations-more-info": "src/more-info.ts",
      },
      formats: ["es"],
      fileName: (_format, name) => `${name}.js`,
    },
  },
  test: {
    environment: "happy-dom",
    globals: true,
    include: ["src/**/*.spec.ts"],
    setupFiles: ["src/test-setup.ts"],
  },
});
