import { config } from "dotenv";
import { execSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
config({ path: resolve(root, ".env.local") });
if (!process.env.DATABASE_URL) {
  console.error("No DATABASE_URL in .env.local. Run: npm run setup:local");
  process.exit(1);
}
execSync("npx prisma migrate deploy", { stdio: "inherit", cwd: root, env: { ...process.env } });
execSync("npx prisma db seed", { stdio: "inherit", cwd: root, env: { ...process.env } });
