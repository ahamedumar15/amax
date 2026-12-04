import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e", workers: 1, reporter: "list", timeout: 180_000, expect: { timeout: 60_000 },
  use: { baseURL: "http://localhost:3502", colorScheme: "light", reducedMotion: "reduce", browserName: "chromium", navigationTimeout: 120_000, actionTimeout: 60_000 },
});
