import fs from "node:fs";
import { defineConfig } from "@playwright/test";

// Ensure local Playwright webServer polling & browser never route 127.0.0.1 through system HTTP proxies
delete process.env.http_proxy;
delete process.env.https_proxy;
delete process.env.HTTP_PROXY;
delete process.env.HTTPS_PROXY;
process.env.NO_PROXY = "127.0.0.1,localhost";
process.env.no_proxy = "127.0.0.1,localhost";

const DEFAULT_CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const candidateChromePath = process.env.CHROME_EXECUTABLE_PATH || DEFAULT_CHROME_PATH;
const executablePath = fs.existsSync(candidateChromePath) ? candidateChromePath : undefined;

const inheritedEnv: Record<string, string> = {};
for (const [k, v] of Object.entries(process.env)) {
  if (v !== undefined) {
    inheritedEnv[k] = v;
  }
}

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: [["list"], ["html", { open: "never" }]],
  timeout: 45_000,
  use: {
    baseURL: "http://127.0.0.1:3100",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    launchOptions: {
      ...(executablePath ? { executablePath } : {}),
      args: ["--proxy-bypass-list=<-loopback>"],
    },
  },
  projects: [
    {
      name: "desktop",
      use: {
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: "tablet",
      use: {
        viewport: { width: 768, height: 1024 },
      },
    },
    {
      name: "mobile",
      use: {
        viewport: { width: 375, height: 812 },
      },
    },
  ],
  webServer: {
    command: "npx.cmd tsx prisma/seed.ts && npx.cmd next start -p 3100 -H 127.0.0.1",
    url: "http://127.0.0.1:3100/api/health",
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      ...inheritedEnv,
      AUTH_SECRET:
        process.env.AUTH_SECRET || "relax-e2e-local-secret-change-in-prod-2026",
      RATE_LIMIT_FORM_MAX: process.env.RATE_LIMIT_FORM_MAX || "50",
      RATE_LIMIT_LOGIN_MAX: process.env.RATE_LIMIT_LOGIN_MAX || "50",
    },
  },
});
