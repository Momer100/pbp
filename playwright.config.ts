import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  workers: 1,
  use: {
    baseURL: process.env.BASE_URL || "http://127.0.0.1:3000",
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
    launchOptions: { executablePath: process.env.CHROME_BIN },
  },
});
