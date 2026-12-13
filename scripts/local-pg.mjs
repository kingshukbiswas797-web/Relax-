import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const port = Number(process.env.LOCAL_PG_PORT || 55432);
const host = "127.0.0.1";
const dataDir = path.resolve(process.cwd(), process.env.LOCAL_PG_DATA_DIR || ".pglite-data");

fs.mkdirSync(dataDir, { recursive: true });

const db = new PGlite(dataDir);
await db.waitReady;

const server = new PGLiteSocketServer({
  db,
  host,
  port,
  maxConnections: 100,
});

await server.start();

const connectionUrl = `postgresql://postgres:postgres@${host}:${port}/postgres?sslmode=disable`;
console.log(`[local-pg] PGlite socket server listening at ${connectionUrl}`);
console.log(`[local-pg] Data directory: ${dataDir}`);

let stopping = false;
async function shutdown(signal) {
  if (stopping) return;
  stopping = true;
  console.log(`[local-pg] Received ${signal}, shutting down...`);
  try {
    await server.stop();
  } catch {
    // ignore stop errors
  }
  try {
    await db.close();
  } catch {
    // ignore close errors
  }
  process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
