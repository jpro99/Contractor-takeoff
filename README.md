# Takeoff Pro — Contractor takeoff & estimating (Stage 1)

Production-oriented **Next.js 15** (App Router) + **TypeScript** + **Tailwind v4** + **shadcn (Base UI)** + **Supabase Auth/Storage** + **PostgreSQL (Prisma 7 + `pg` adapter)** + **TanStack Query** + **PDF.js** in the takeoff surface.

**Stage 1 delivered:** relational schema, org/project/plan set/sheet model, authenticated shell UI, project CRUD, PDF upload to object storage, per-page `plan_sheets` records, and an in-browser **per-sheet** PDF viewer with uncalibrated watermark, zoom, and a status bar placeholder for calibration. Roadmap placeholder screens are wired in the left nav (Stage 2–5 copy).

**Coming next (per roadmap):** calibration wizards, OCR/scale candidates, full manual takeoff tools + geometry + undo, flooring pricing engine, outputs (proposal PDF, work order, field packet, annotated export), and AI suggestion overlays with review.

---

## Prerequisites

- **Node 20+**
- For **local Supabase**: [Docker Desktop](https://docs.docker.com/desktop/) (required by the Supabase CLI stack).

---

## Setup (read this; it replaces guesswork in the Supabase UI)

**Full step-by-step for local Docker and for hosted `supabase.com` projects** (API keys, database URL, storage SQL, who creates what first):

→ **[`docs/SETUP-SUPABASE.md`](docs/SETUP-SUPABASE.md)**  

**Fast path on Windows after Docker is running:**

```powershell
cd "C:\Projects\Contractor take off estimator"
npm install
npm run setup:local
npm run dev
```

`setup:local` runs `supabase start`, writes `.env.local` with the local API URL and keys, then applies Prisma migrations and seed. Create an Auth user in **Supabase Studio** (URL from `npm run supabase:status`) before using `/login`.

**Environment file templates:** copy [`.env.example`](.env.example) to `.env` (or use the `.env.local` created by `setup:local` for local dev).

**Seed** creates a Prisma `users` row with id `00000000-0000-0000-0000-000000000001` (for optional `SUPABASE_AUTH_BYPASS=1` dev), a demo org, sample project, pricing book, and product — see [`.env.example`](.env.example) for bypass flags (never in production).

---

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Dev server (Turbopack) |
| `npm run build` / `npm start` | Production build and start |
| `npm run test` | Vitest (e.g. scale string helper) |
| `npm run lint` | ESLint |
| `npm run setup:local` | `supabase start` + write `.env.local` + Prisma migrate + seed ([`docs/SETUP-SUPABASE.md`](docs/SETUP-SUPABASE.md)) |
| `npm run supabase:status` | Show local API URL, Studio URL, DB URL, keys |
| `npm run db:local` | `prisma migrate deploy` + `prisma db seed` using `.env.local` |
| `npm run db:generate` | `prisma generate` |
| `npm run db:migrate` | `prisma migrate dev` |
| `npm run db:push` | `prisma db push` (prototyping only) |
| `npm run db:seed` | Seed dev data |

---

## Architecture (bounded contexts in code)

1. **Auth & organizations** — `users`, `organizations`, `organization_members`; `upsertUserFromAuth` on first login.
2. **Projects & plan sets** — `projects`, `plan_sets`, `plan_sheets` (one row per PDF page), storage keys on `plan_sets`.
3. **Sheets & calibration** — `calibrations`, `scale_detections`, `sheet_ocr_blocks` (ready for Stage 2).
4. **Takeoff geometry** — `takeoff_layers`, `takeoff_objects`, `takeoff_vertices` (normalized document-space coords).
5. **Pricing** — `pricing_books`, `pricing_rules`, `products`, `labor_rate_tables`, `waste_rule_tables`, `estimate_scenarios`, `estimate_line_items`.
6. **Outputs** — `proposals`, `work_orders`, `installer_packets`, `exports`.
7. **Review** — `comments`, `tasks`, `audit_events`.
8. **AI pipeline** — `ai_jobs`, `ai_suggestions` (draft-only semantics in later stages).

---

## API routes (Stage 1)

- `POST /api/projects` — create project (org membership checked).
- `POST /api/plan-sets/upload` — multipart: `file`, `projectId`, `organizationId`, `setName`; uses PDF.js in Node to count pages, stores PDF, creates `PlanSet` + N `PlanSheet` rows.
- `GET /api/storage/signed-url?key=…&organizationId=…` — short-lived read URL for the plan viewer.

---

## Testing

- **Unit:** `src/lib/geometry/parse-scale.test.ts` (starter for imperial `1/4" = 1'-0"`-style parsing; Stage 2 will connect to OCR and calibration).
- **E2E** is planned for the upload-to-estimate flow in a later hardening pass.

---

## Data accuracy principles (enforced in later stages)

- Raw geometry in **document space**; derived lengths/areas recompute from **active calibration** — never only store rounded sell quantities without back-links.
- **AI never silently mutates** approved takeoff: suggestions use `is_ai_draft` and review tables.
- **Uncalibrated** sheets are visibly flagged in the viewer until an estimator confirms scale.

---

## License

Proprietary (your product). Add a `LICENSE` when you are ready to distribute.

---

## Migrations

Initial SQL is under `prisma/migrations/0_init/`. For new environments, run `prisma migrate deploy` (or `migrate dev` in development) against your `DATABASE_URL` defined in `prisma.config.ts` / env.

---

## Cursor / continuing development

- **Stage 2:** Scale OCR pipeline, calibration modals, Zustand takeoff store, fabric/SVG or canvas interaction layer, persist vertices.
- **Stage 3:** Flooring line-item engine, scenario builder, basic proposal PDF.
- **Stage 4:** AI wall/room/symbol drafts + NL assistant.
- **Stage 5:** Perf (large PDFs, spatial indexing), RLS policies in Supabase, e2e tests, audit completeness.

The repository name on disk can include spaces; the npm package name is `contractor-takeoff-estimator`.
