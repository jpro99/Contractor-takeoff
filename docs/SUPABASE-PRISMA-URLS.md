# Supabase + Prisma: two connection strings

From **Connect → ORM → Prisma**, Supabase gives:

1. **`DATABASE_URL`** — **pooled**, port **6543** (`...pooler.supabase.com:6543`). Use this for the **running app** (Next.js + `src/lib/db.ts`). Resolves in DNS; good for many requests.

2. **`DIRECT_URL`** — **session / migrations**, port **5432** on the **same** `pooler.supabase.com` host. Use this for **`npx prisma migrate`**, `db push`, and `prisma db seed` (Prisma 7 reads it via `prisma.config.ts`).

Put **both** in **`.env.local`**, with `[YOUR-PASSWORD]` replaced by your real database password (no brackets). Add at the end of each URI if missing: `?sslmode=require` (or `&sslmode=require` if the URL already has `?`).

Do **not** use `db.xxxxx.supabase.co` for Prisma if the dashboard shows the **`aws-0-...-pooler.supabase.com`** strings — the pooler host is the one that resolves and matches Supavisor/IPv4.

See also [Supabase: Prisma](https://supabase.com/docs/guides/database/prisma).
