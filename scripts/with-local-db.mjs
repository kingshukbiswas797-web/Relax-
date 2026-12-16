import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { startLocalPg } from "./local-pg.mjs";

function parseArgs(argv) {
  let ephemeral = false;
  let quiet = false;
  const rest = [];
  let afterDoubleDash = false;

  for (const arg of argv) {
    if (afterDoubleDash) {
      rest.push(arg);
      continue;
    }
    if (arg === "--") {
      afterDoubleDash = true;
      continue;
    }
    if (arg === "--ephemeral") {
      ephemeral = true;
      continue;
    }
    if (arg === "--quiet") {
      quiet = true;
      continue;
    }
    rest.push(arg);
  }

  return { ephemeral, quiet, commandArgs: rest };
}

function normalizeCommand(cmd) {
  if (process.platform === "win32") {
    if (cmd === "npm") return "npm.cmd";
    if (cmd === "npx") return "npx.cmd";
  }
  return cmd;
}

function buildSanitizedEnv(databaseUrl) {
  const env = { ...process.env };
  delete env.http_proxy;
  delete env.https_proxy;
  delete env.HTTP_PROXY;
  delete env.HTTPS_PROXY;
  env.NO_PROXY = "127.0.0.1,localhost";
  env.no_proxy = "127.0.0.1,localhost";
  if (databaseUrl) {
    env.DATABASE_URL = databaseUrl;
  }
  return env;
}

async function main() {
  const { ephemeral, quiet, commandArgs } = parseArgs(process.argv.slice(2));

  if (commandArgs.length === 0) {
    console.error(
      "Usage: node scripts/with-local-db.mjs [--ephemeral] [--quiet] -- <command> [args...]"
    );
    process.exit(2);
  }

  if (
    !ephemeral &&
    !process.env.DATABASE_URL &&
    existsSync(".env") &&
    typeof process.loadEnvFile === "function"
  ) {
    process.loadEnvFile(".env");
  }

  const externalDatabaseUrl =
    !ephemeral && process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0
      ? process.env.DATABASE_URL.trim()
      : null;

  let pgInstance = null;
  let databaseUrl = externalDatabaseUrl;

  if (!databaseUrl) {
    pgInstance = await startLocalPg({ ephemeral, quiet });
    databaseUrl = pgInstance.url;
  } else if (!quiet) {
    console.log("[with-local-db] Using configured external DATABASE_URL.");
  }

  const [rawCmd, ...args] = commandArgs;
  const cmd = normalizeCommand(rawCmd);
  const childEnv = buildSanitizedEnv(databaseUrl);

  const isWin = process.platform === "win32";
  const spawnBin = isWin ? process.env.ComSpec || "cmd.exe" : cmd;
  const spawnArgs = isWin ? ["/d", "/c", cmd, ...args] : args;

  const child = spawn(spawnBin, spawnArgs, {
    env: childEnv,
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

  const exitCode = await new Promise((resolve) => {
    child.on("error", (err) => {
      console.error("[with-local-db] Failed to launch child command:", err);
      resolve(1);
    });
    child.on("exit", (code, signal) => {
      if (typeof code === "number") {
        resolve(code);
      } else if (signal) {
        resolve(1);
      } else {
        resolve(0);
      }
    });
  });

  if (pgInstance) {
    await pgInstance.stop();
  }

  process.exit(exitCode);
}

main().catch((err) => {
  console.error("[with-local-db] Fatal error:", err);
  process.exit(1);
});
