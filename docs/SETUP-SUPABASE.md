# Supabase setup (local + cloud) — do this, in order

This is the exact sequence the app expects. No guessing which dashboard click comes first.

**Cloud Prisma (hosted Supabase):** use **Connect → ORM → Prisma** and set **two** env vars, `DATABASE_URL` (port **6543** pooled) and `DIRECT_URL` (port **5432** migrations) on the **`aws-…-pooler.supabase.com`** host — not `db.…supabase.co` unless that is what Connect shows. Details: [`SUPABASE-PRISMA-URLS.md`](SUPABASE-PRISMA-URLS.md).

---

## A) Local development (your machine, full stack)

**Prerequisites**

1. [Docker Desktop for Windows](https://docs.docker.com/desktop/) — install, start Docker.
2. Node 20+ (you already have this for Next.js).

**One command (automated)**

```powershell
cd "C:\Projects\Contractor take off estimator"
npm run setup:local
```

This script will:

1. Run `npx supabase start` (pulls images, starts API, Auth, DB, Storage, Studio, etc.).
2. Write **`.env.local`** with `DATABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (from `supabase status` when possible, otherwise the standard local demo values).
3. Back up an existing `.env.local` to `.env.local.bak`.
4. Run `prisma migrate deploy` and `prisma db seed` against the **same** Postgres (so app tables + seed user exist).
5. Apply the SQL in `supabase/migrations/` (including the **`plan-pdfs`** storage bucket and RLS policies) when the stack starts.

**Then create a login user**

1. Open **Supabase Studio** — URL is printed by `npx supabase status` (usually `http://127.0.0.1:54323`).
2. Go to **Authentication → Users → Add user** (email + password), or enable email sign-up in Auth settings and register from the app.

**Run the app**

```powershell
npm run dev
```

Open `/login`, sign in with the user you created. You do **not** need `SUPABASE_AUTH_BYPASS` when using real local Auth.

**If `setup:local` fails on “Docker / pipe / docker_engine”**  
Start Docker Desktop and try `npm run supabase:start` again, then `npm run db:local` (re-runs Prisma migrate + seed using `.env.local`).

---

## B) Hosted Supabase (staging / production on supabase.com)

You cannot create a cloud project from this repo without your Supabase account. Do this in the browser; then connect the app with env vars.

1. **Create a project** at [supabase.com/dashboard](https://supabase.com/dashboard) (choose org, region, strong DB password — save it).

2. **API keys** (Project **Settings → API**):
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

3. **Database URL** (Project **Settings → Database**):
   - Use the **connection string** (URI) for Prisma. Prefer the **Session mode** or **Direct** string as [Supabase documents](https://supabase.com/docs/guides/database/connecting-to-postgres) for your case.
   - Set as `DATABASE_URL` in your hosting (Vercel, etc.) or in `.env.local` for testing.

4. **Storage + policies** (required for plan PDFs):  
   In the Supabase **SQL Editor**, run the contents of:

   `supabase/migrations/20260122000000_storage_plan_pdfs.sql`

   That creates the private bucket **`plan-pdfs`** and policies so **authenticated** users can read/write objects (same behavior as local).

5. **Apply app schema (Prisma)** on the hosted DB:

   ```powershell
   $env:DATABASE_URL="postgres://..."   # your hosted URI
   npx prisma migrate deploy
   npx prisma db seed
   ```

   (Or set `DATABASE_URL` in `.env` / CI and run the same commands.)

6. **Deploy the Next app** with `NEXT_PUBLIC_SUPABASE_*` and `DATABASE_URL` set. No `SUPABASE_AUTH_BYPASS` in production.

---

## C) What is *not* optional

| Item | Why |
| --- | --- |
| Bucket **`plan-pdfs`** + SQL migration | Uploads and signed URLs use this bucket name in code. |
| Prisma migrations on the same database | `users`, `projects`, `plan_sets`, etc. live in `public` via Prisma. |
| A real Auth user in hosted Supabase | `upsertUserFromAuth` + login need a user in `auth.users`. |

---

## D) Useful npm scripts

| Script | What it does |
| --- | --- |
| `npm run setup:local` | Full local bring-up (see section A). |
| `npm run supabase:status` | Show API URL, keys, Studio URL, DB URL. |
| `npm run supabase:stop` | Stop local containers. |
| `npm run db:local` | `prisma migrate deploy` + `prisma db seed` using **`.env.local`**. |

---

## E) Honest limitations

- **I (the agent) cannot** log into your Supabase account or create a cloud project for you.  
- **This repo can** give you a repeatable local stack, SQL you can paste into the hosted SQL editor, and scripts that wire Prisma to the same database Supabase runs.

If Docker is not running, `supabase start` will fail until you start Docker — that is expected, not a missing file in the repo.
