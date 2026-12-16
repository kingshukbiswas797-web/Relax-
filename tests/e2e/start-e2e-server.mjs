import { execFileSync, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

const isWin = process.platform === "win32";
const npmCmd = isWin ? "npm.cmd" : "npm";
const npxCmd = isWin ? "npx.cmd" : "npx";
const port = process.env.PORT || "3100";

function buildCleanEnv() {
  const env = { ...process.env };
  delete env.http_proxy;
  delete env.https_proxy;
  delete env.HTTP_PROXY;
  delete env.HTTPS_PROXY;
  env.NO_PROXY = "127.0.0.1,localhost";
  env.no_proxy = "127.0.0.1,localhost";
  if (!env.AUTH_SECRET || env.AUTH_SECRET.length < 32) {
    env.AUTH_SECRET = "relax-tehatta-e2e-test-auth-secret-minimum-32-chars";
  }
  return env;
}

const cleanEnv = buildCleanEnv();

function runSync(cmd, args) {
  const bin = isWin ? process.env.ComSpec || "cmd.exe" : cmd;
  const finalArgs = isWin ? ["/d", "/c", cmd, ...args] : args;
  execFileSync(bin, finalArgs, {
    cwd: process.cwd(),
    env: cleanEnv,
    stdio: "inherit",
  });
}

console.log("[e2e-server] Applying Prisma migrations and seeding database...");
runSync(npxCmd, ["prisma", "migrate", "deploy"]);
runSync(npxCmd, ["tsx", "prisma/seed.ts"]);

const hasBuild = existsSync(path.resolve(process.cwd(), ".next/BUILD_ID"));
const useDev = process.env.PLAYWRIGHT_USE_DEV === "1" || !hasBuild;

const serverArgs = useDev
  ? ["run", "dev", "--", "--port", port, "--hostname", "127.0.0.1"]
  : ["run", "start", "--", "-p", port, "-H", "127.0.0.1"];

console.log(
  `[e2e-server] Starting Next.js (${useDev ? "dev" : "production start"}) on 127.0.0.1:${port}...`
);

const bin = isWin ? process.env.ComSpec || "cmd.exe" : npmCmd;
const finalArgs = isWin ? ["/d", "/c", npmCmd, ...serverArgs] : serverArgs;

const child = spawn(bin, finalArgs, {
  cwd: process.cwd(),
  env: cleanEnv,
  stdio: "inherit",
  shell: false,
});

const forwardSignal = (signal) => {
  if (!child.killed) {
    try {
      child.kill(signal);
    } catch {
      // Ignore
    }
  }
};

process.on("SIGINT", () => forwardSignal("SIGINT"));
process.on("SIGTERM", () => forwardSignal("SIGTERM"));

child.on("exit", (code) => {
  process.exit(code ?? 0);
});
