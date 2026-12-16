import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { getDatabaseUrl, getPgPoolMax } from "@/lib/env";

const globalForDb = globalThis as unknown as {
  relaxPgPool?: Pool;
  relaxPrisma?: PrismaClient;
  relaxDbUrl?: string;
};

function createPrismaClient(): PrismaClient {
  const connectionString = getDatabaseUrl();
  const max = getPgPoolMax(connectionString);

  const pool =
    globalForDb.relaxPgPool && globalForDb.relaxDbUrl === connectionString
      ? globalForDb.relaxPgPool
      : new Pool({
          connectionString,
          max,
          idleTimeoutMillis: 30_000,
          connectionTimeoutMillis: 10_000,
        });

  if (process.env.NODE_ENV !== "production") {
    globalForDb.relaxPgPool = pool;
    globalForDb.relaxDbUrl = connectionString;
  }

  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

export function getDb(): PrismaClient {
  const connectionString = getDatabaseUrl();
  if (
    globalForDb.relaxPrisma &&
    globalForDb.relaxDbUrl === connectionString
  ) {
    return globalForDb.relaxPrisma;
  }

  const client = createPrismaClient();
  if (process.env.NODE_ENV !== "production") {
    globalForDb.relaxPrisma = client;
    globalForDb.relaxDbUrl = connectionString;
  }
  return client;
}

export const prisma: PrismaClient = getDb();

export async function checkDatabaseHealth(): Promise<{
  connected: boolean;
  latencyMs: number;
}> {
  const startedAt = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return {
      connected: true,
      latencyMs: Date.now() - startedAt,
    };
  } catch {
    return {
      connected: false,
      latencyMs: Date.now() - startedAt,
    };
  }
}
