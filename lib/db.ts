import path from "node:path";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

/** Normaliza file:./... para um caminho absoluto, mantendo Postgres/Mysql intactos. */
export function resolveDatabaseUrl(raw: string | undefined): string {
  const value = raw?.trim() || "file:./dev.db";
  if (!value.startsWith("file:") || value.startsWith("file:/")) return value;
  return `file:${path.resolve(/* turbopackIgnore: true */ process.cwd(), value.slice("file:".length))}`;
}

const url = resolveDatabaseUrl(process.env.DATABASE_URL);

const adapter = url.startsWith("file:")
  ? new PrismaBetterSqlite3({ url })
  : new PrismaPg(url);

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
