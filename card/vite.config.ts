import { defineConfig } from "vite";

// One self-contained ES module, served by the integration (custom_components/vigie/frontend).
export default defineConfig({
  build: {
    lib: { entry: "src/vigie-card.ts", formats: ["es"], fileName: () => "vigie-card.js" },
    outDir: "../custom_components/vigie/frontend",
    emptyOutDir: false,
    target: "es2021",
    minify: "esbuild",
    sourcemap: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
  test: { environment: "happy-dom", include: ["test/**/*.test.ts"] },
});
