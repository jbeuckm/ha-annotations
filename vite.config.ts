import { defineConfig } from "vitest/config";

export default defineConfig({
  build: {
    outDir: "custom_components/annotations/frontend",
    emptyOutDir: false,
    sourcemap: false,
    lib: {
      entry: "src/index.ts",
      formats: ["es"],
      fileName: () => "annotations.js",
    },
  },
  test: {
    environment: "happy-dom",
    globals: true,
    include: ["src/**/*.spec.ts"],
  },
});
