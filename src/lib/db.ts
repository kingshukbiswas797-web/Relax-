import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";
import { getEnv } from "./env";

declare global {
  var __relaxPgPool: Pool | undefined;
  var __relaxPrisma: PrismaClient | undefined;
}

function createPrismaClient(): PrismaClient {
  const { DATABASE_URL } = getEnv();
  const pool =
    globalThis.__relaxPgPool ??
    new Pool({
      connectionString: DATABASE_URL,
      max: Number(process.env.PG_POOL_MAX || 5),
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });

  globalThis.__relaxPgPool = pool;

  const adapter = new PrismaPg(pool);
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

export const prisma: PrismaClient = globalThis.__relaxPrisma ?? createPrismaClient();

globalThis.__relaxPrisma = prisma;
