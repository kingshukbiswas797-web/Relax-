import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const HOST = "127.0.0.1";

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, HOST, () => {
      const addr = srv.address();
      if (!addr || typeof addr === "string") {
        srv.close(() => reject(new Error("Failed to allocate an ephemeral port")));
        return;
      }
      const { port } = addr;
      srv.close((err) => {
        if (err) reject(err);
        else resolve(port);
      });
    });
  });
}

function isPortFree(port) {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", () => resolve(false));
    srv.listen(port, HOST, () => {
      srv.close(() => resolve(true));
    });
  });
}

async function resolvePort(ephemeral, requestedPort) {
  if (typeof requestedPort === "number" && Number.isFinite(requestedPort) && requestedPort > 0) {
    if (!ephemeral) return requestedPort;
    if (await isPortFree(requestedPort)) return requestedPort;
  }
  if (ephemeral) {
    const envTestPort = Number.parseInt(process.env.LOCAL_PG_TEST_PORT || "", 10);
    if (Number.isFinite(envTestPort) && envTestPort > 0 && (await isPortFree(envTestPort))) {
      return envTestPort;
    }
    return getFreePort();
  }
  return Number.parseInt(process.env.LOCAL_PG_PORT || "55432", 10) || 55432;
}

export async function startLocalPg(options = {}) {
  const ephemeral = Boolean(options.ephemeral);
  const quiet = Boolean(options.quiet);
  const port = await resolvePort(ephemeral, options.port);

  let tempDir = null;
  let db;

  if (ephemeral) {
    if (options.useTempDir) {
      tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "relax-pglite-"));
      db = new PGlite(tempDir);
    } else {
      db = new PGlite();
    }
  } else {
    const dataDir = path.resolve(
      process.cwd(),
      options.dataDir || process.env.LOCAL_PG_DATA_DIR || ".pglite-data"
    );
    fs.mkdirSync(dataDir, { recursive: true });
    db = new PGlite(dataDir);
  }

  await db.waitReady;

  const server = new PGLiteSocketServer({
    db,
    host: HOST,
    port,
    maxConnections: 16,
  });

  await server.start();

  const url = `postgresql://postgres:postgres@${HOST}:${port}/postgres?sslmode=disable`;
  if (!quiet) {
    console.log(
      `[local-pg] PGlite PostgreSQL listening on ${HOST}:${port} (${ephemeral ? "ephemeral" : "persistent"})`
    );
  }

  let stopped = false;
  async function stop() {
    if (stopped) return;
    stopped = true;
    try {
      await server.stop();
    } catch {
      // Ignore shutdown errors when already closed
    }
    try {
      await db.close();
    } catch {
      // Ignore PGlite close errors on exit
    }
    if (tempDir) {
      try {
        fs.rmSync(tempDir, { recursive: true, force: true });
      } catch {
        // Best-effort cleanup
      }
    }
  }

  return {
    host: HOST,
    port,
    url,
    ephemeral,
    stop,
  };
}

const isMain =
  typeof process.argv[1] === "string" &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  const args = process.argv.slice(2);
  const ephemeral = args.includes("--ephemeral");
  let instance;

  const shutdown = async (signal) => {
    console.log(`[local-pg] Received ${signal}, shutting down...`);
    if (instance) {
      await instance.stop();
    }
    process.exit(0);
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));

  startLocalPg({ ephemeral })
    .then((inst) => {
      instance = inst;
      console.log(`[local-pg] DATABASE_URL=${inst.url}`);
    })
    .catch((err) => {
      console.error("[local-pg] Failed to start:", err);
      process.exit(1);
    });
}
