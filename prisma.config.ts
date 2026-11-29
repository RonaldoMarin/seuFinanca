import "dotenv/config";
import path from "node:path";
import { defineConfig } from "prisma/config";

/** Resolve `file:./...` against the project root so CLI and runtime agree. */
function resolveDatabaseUrl(raw: string | undefined): string {
  const value = raw?.trim() || "file:./dev.db";
  if (!value.startsWith("file:") || value.startsWith("file:/")) return value;
  return `file:${path.resolve(process.cwd(), value.slice("file:".length))}`;
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: resolveDatabaseUrl(process.env.DATABASE_URL) },
});
