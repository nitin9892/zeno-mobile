import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts"],
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "apps/web/src"),
      "@platform/types": path.resolve(import.meta.dirname, "packages/types/src/index.ts"),
      "@platform/config": path.resolve(import.meta.dirname, "packages/config/src/index.ts"),
      "@platform/validation": path.resolve(import.meta.dirname, "packages/validation/src/index.ts"),
      "@platform/business-logic": path.resolve(
        import.meta.dirname,
        "packages/business-logic/src/index.ts"
      ),
    },
  },
});
