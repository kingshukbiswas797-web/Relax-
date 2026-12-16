import fs from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Clear loopback proxy variables inherited from the host session so localhost tests connect directly
delete process.env.http_proxy;
delete process.env.https_proxy;
delete process.env.HTTP_PROXY;
delete process.env.HTTPS_PROXY;
process.env.NO_PROXY = "127.0.0.1,localhost";
process.env.no_proxy = "127.0.0.1,localhost";

function detectLocalBrowserExecutable() {
  const candidates = [
    process.env.CHROME_EXECUTABLE_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  ].filter((p): p is string => Boolean(p && p.trim().length > 0));

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return undefined;
}

const isWindows = process.platform === "win32";
const npmCmd = isWindows ? "npm.cmd" : "npm";
const npxCmd = isWindows ? "npx.cmd" : "npx";
const port = Number.parseInt(process.env.PLAYWRIGHT_PORT || "3100", 10) || 3100;
const baseURL = process.env.PLAYWRIGHT_BASE_URL || `http://127.0.0.1:${port}`;
const executablePath = detectLocalBrowserExecutable();

function buildSanitizedServerEnv(): Record<string, string> {
  const env: Record<string, string> = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (typeof v !== "string") continue;
    if (["http_proxy", "https_proxy", "HTTP_PROXY", "HTTPS_PROXY"].includes(k)) {
      continue;
    }
    env[k] = v;
  }
  env.NO_PROXY = "127.0.0.1,localhost";
  env.no_proxy = "127.0.0.1,localhost";
  env.PORT = String(port);
  env.NEXT_PUBLIC_SITE_URL = baseURL;
  if (!env.AUTH_SECRET || env.AUTH_SECRET.length < 32) {
    env.AUTH_SECRET = "relax-tehatta-e2e-test-auth-secret-minimum-32-chars";
  }
  return env;
}

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: {
    timeout: 12_000,
  },
  reporter: [["list"]],
  metadata: {
    npmCmd,
    npxCmd,
  },
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    launchOptions: {
      ...(executablePath ? { executablePath } : {}),
      args: ["--proxy-bypass-list=<-loopback>"],
    },
  },
  projects: [
    {
      name: "public-rubric",
      testMatch: /public-navigation-and-rubric\.spec\.ts/,
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: "interactive-flows",
      testMatch: /interactive-and-admin-flows\.spec\.ts/,
      dependencies: ["public-rubric"],
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
  webServer: {
    command: "node tests/e2e/start-e2e-server.mjs",
    url: `${baseURL}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: buildSanitizedServerEnv(),
  },
});
