import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  retries: 0,
  use: {
    baseURL: "http://127.0.0.1:3195",
    channel: "chrome",
    headless: true,
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node ../../scripts/next-run.mjs start -p 3195",
    cwd: "./apps/web",
    port: 3195,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
