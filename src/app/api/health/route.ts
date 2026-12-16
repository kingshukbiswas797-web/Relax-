import { ok, handleRouteError } from "@/lib/api-response";
import { checkDatabaseHealth } from "@/lib/db";
import { getStorageMode } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = await checkDatabaseHealth();
    const storageMode = getStorageMode();
    const status = db.connected ? "ok" : "degraded";

    return ok(
      {
        status,
        database: {
          connected: db.connected,
          latencyMs: db.latencyMs,
        },
        storageMode,
        timestamp: new Date().toISOString(),
      },
      undefined,
      { status: db.connected ? 200 : 503 }
    );
  } catch (error) {
    return handleRouteError(error, "GET /api/health");
  }
}
