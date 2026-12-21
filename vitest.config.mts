import { defineConfig } from "vitest/config";

// One entry point to run every package's tests from the repo root (`pnpm test:all`).
export default defineConfig({
  test: { projects: ["apps/*", "packages/*"] },
});
