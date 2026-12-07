import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    include: ["spec/**/*Spec.js"],
    setupFiles: ["./spec/setup-test-globals.js"],
    browser: {
      enabled: true,
      provider: "playwright",
      headless: true,
      instances: [{ browser: "chromium" }, { browser: "firefox" }],
    },
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      reportsDirectory: "coverage",
      include: ["src/**/*.js"],
    },
  },
});
