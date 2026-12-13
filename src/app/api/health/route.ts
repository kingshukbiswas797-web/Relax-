import { apiError, apiOk } from "@/lib/api-response";
import { prisma } from "@/lib/db";
import { getStorageMode } from "@/lib/env";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET() {
  const storageMode = getStorageMode();

  try {
    await prisma.$queryRaw`SELECT 1`;
    return apiOk({
      ok: true,
      db: "connected",
      storageMode,
    });
  } catch (err) {
    logger.error("Health check database failure", {
      error: err instanceof Error ? err.message : String(err),
    });
    return apiError("DB_UNAVAILABLE", "Database connection check failed", 503, {
      db: "disconnected",
      storageMode,
    });
  }
}
