import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

function parseArgs(argv) {
  let ephemeral = false;
  let migrate = true;
  let seed = false;
  let portOverride = null;
  const cmdParts = [];
  let afterDoubleDash = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (afterDoubleDash) {
      cmdParts.push(arg);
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
    if (arg === "--no-migrate") {
      migrate = false;
      continue;
    }
    if (arg === "--seed") {
      seed = true;
      continue;
    }
    if (arg === "--port" && argv[i + 1]) {
      portOverride = Number(argv[i + 1]);
      i += 1;
      continue;
    }
    cmdParts.push(arg);
  }

  return { ephemeral, migrate, seed, portOverride, cmdParts };
}

function isPortOpen(host, port) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(500);
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("timeout", () => {
      socket.destroy();
      resolve(false);
    });
    socket.once("error", () => {
      socket.destroy();
      resolve(false);
    });
    socket.connect(port, host);
  });
}

function getFreePort(host, preferredPort) {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", () => {
      const fallback = net.createServer();
      fallback.unref();
      fallback.on("error", reject);
      fallback.listen(0, host, () => {
        const addr = fallback.address();
        const freePort = typeof addr === "object" && addr ? addr.port : 0;
        fallback.close(() => resolve(freePort));
      });
    });
    srv.listen(preferredPort, host, () => {
      srv.close(() => resolve(preferredPort));
    });
  });
}

function quoteArgForShell(arg) {
  if (!/[\s"&|<>^()]/.test(arg)) return arg;
  return `"${arg.replace(/"/g, '\\"')}"`;
}

function runShellCommand(command, args, env) {
  return new Promise((resolve, reject) => {
    const fullCommand = [command, ...args.map(quoteArgForShell)].join(" ");
    const child = spawn(fullCommand, {
      stdio: "inherit",
      shell: true,
      env,
    });
    child.on("error", reject);
    child.on("close", (code, signal) => {
      if (signal) {
        resolve(1);
      } else {
        resolve(code ?? 0);
      }
    });
  });
}

const { ephemeral, migrate, seed, portOverride, cmdParts } = parseArgs(process.argv.slice(2));

if (cmdParts.length === 0) {
  console.error("Usage: node scripts/with-local-db.mjs [--ephemeral] [--seed] -- <command...>");
  process.exit(1);
}

const host = "127.0.0.1";
const preferredPort = portOverride ?? Number(
  ephemeral ? process.env.LOCAL_PG_TEST_PORT || 55433 : process.env.LOCAL_PG_PORT || 55432
);

let db = null;
let server = null;
let tempDir = null;
let activePort = preferredPort;
let startedServer = false;

async function cleanup() {
  if (server) {
    try {
      await server.stop();
    } catch {
      // ignore
    }
    server = null;
  }
  if (db) {
    try {
      await db.close();
    } catch {
      // ignore
    }
    db = null;
  }
  if (tempDir && fs.existsSync(tempDir)) {
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {
      // ignore on Windows file lock race
    }
  }
}

try {
  if (ephemeral) {
    activePort = await getFreePort(host, preferredPort);
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "relax-pglite-"));
    db = new PGlite(tempDir);
    await db.waitReady;
    server = new PGLiteSocketServer({
      db,
      host,
      port: activePort,
      maxConnections: 100,
    });
    await server.start();
    startedServer = true;
  } else {
    const alreadyRunning = await isPortOpen(host, activePort);
    if (!alreadyRunning) {
      const dataDir = path.resolve(
        process.cwd(),
        process.env.LOCAL_PG_DATA_DIR || ".pglite-data"
      );
      fs.mkdirSync(dataDir, { recursive: true });
      db = new PGlite(dataDir);
      await db.waitReady;
      server = new PGLiteSocketServer({
        db,
        host,
        port: activePort,
        maxConnections: 100,
      });
      await server.start();
      startedServer = true;
    }
  }

  const databaseUrl = `postgresql://postgres:postgres@${host}:${activePort}/postgres?sslmode=disable`;
  const childEnv = {
    ...process.env,
    DATABASE_URL: databaseUrl,
  };

  if (startedServer) {
    console.log(`[with-local-db] Using ${ephemeral ? "ephemeral" : "persistent"} PGlite at ${databaseUrl}`);
  } else {
    console.log(`[with-local-db] Reusing running PGlite at ${databaseUrl}`);
  }

  const migrationsDir = path.resolve(process.cwd(), "prisma", "migrations");
  if (ephemeral && migrate && fs.existsSync(migrationsDir)) {
    const npxBin = process.platform === "win32" ? "npx.cmd" : "npx";
    const migCode = await runShellCommand(npxBin, ["prisma", "migrate", "deploy"], childEnv);
    if (migCode !== 0) {
      await cleanup();
      process.exit(migCode);
    }
  }

  if (ephemeral && seed) {
    const npxBin = process.platform === "win32" ? "npx.cmd" : "npx";
    const seedCode = await runShellCommand(npxBin, ["tsx", "prisma/seed.ts"], childEnv);
    if (seedCode !== 0) {
      await cleanup();
      process.exit(seedCode);
    }
  }

  const [command, ...args] = cmdParts;
  const exitCode = await runShellCommand(command, args, childEnv);
  await cleanup();
  process.exit(exitCode);
} catch (error) {
  console.error("[with-local-db] Error:", error);
  await cleanup();
  process.exit(1);
}
