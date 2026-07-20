// Load .env, then .env.local (same order as Next.js; local overrides for real Supabase / secrets).
import { config } from "dotenv";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "prisma/config";

const root = process.cwd();
config({ path: resolve(root, ".env") });
if (existsSync(resolve(root, ".env.local"))) {
  config({ path: resolve(root, ".env.local"), override: true });
}

function prismaCliDatabaseUrl(): string {
  const direct = process.env["DIRECT_URL"];
  const pooled = process.env["DATABASE_URL"];
  if (direct) {
    return direct;
  }
  if (pooled) {
    return pooled;
  }
  throw new Error("Set DIRECT_URL (Supabase ORM, port 5432) and DATABASE_URL (port 6543) in .env.local — see docs/SUPABASE-PRISMA-URLS.md");
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "npx tsx prisma/seed.ts",
  },
  // migrate / db seed: DIRECT_URL. Runtime app: DATABASE_URL in src/lib/db.ts
  datasource: {
    url: prismaCliDatabaseUrl(),
  },
});
