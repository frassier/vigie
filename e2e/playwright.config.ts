import { defineConfig, devices } from "@playwright/test";

// Chromium-engine tests use real Google Chrome: Playwright's open-source Chromium
// has no H.264 decoder. WebKit stands in for Safari/iOS (closest available engine).
export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  retries: 0,
  // One test at a time: the tests share one dev Home Assistant and its data (deletes, new files,
  // timings). Parallel runs made them interfere (3.1 full pass, 2026-12-14).
  workers: 1,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  use: {
    baseURL: process.env.HA_URL ?? "http://ha:8123",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chrome-desktop", use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 1440, height: 900 } } },
    { name: "chrome-phone", use: { ...devices["Pixel 7"], channel: "chrome", viewport: { width: 390, height: 844 } } },
    { name: "webkit-phone", use: { ...devices["iPhone 15"], viewport: { width: 390, height: 844 } } },
  ],
});
