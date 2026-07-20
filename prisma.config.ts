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
  // `prisma generate` (postinstall / Vercel) does not need a live DB URL.
  // migrate / seed still require DIRECT_URL or DATABASE_URL in the environment.
  return "postgresql://postgres:postgres@127.0.0.1:5432/postgres";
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
