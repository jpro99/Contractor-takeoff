# Takeoff Pro — Contractor takeoff & estimating

**Field (iPad):** walk into a room → tap Scan → review walls/doors → save → multi-room building totals → rough paint/flooring bid → share/print.  
**Office (web):** same jobs sync for review, rate cards, and full print packets.

## What works now

| Surface | Capability |
| --- | --- |
| **iPad app** `ios/ContractorField` | RoomPlan LiDAR scan, multi-room jobs, hotel ×N, rough estimate, Share sheet |
| **Web** | Projects, field job page, rooms list, estimates, field rates, print packet (maps + bid) |
| **API** | `/api/field/*` with Bearer Supabase token for the iPad |

## iPad (Mac + LiDAR device)

See **[`ios/ContractorField/README.md`](ios/ContractorField/README.md)** — generate Xcode project with XcodeGen, sign, run on iPad Pro.

## Web / backend

Production-oriented **Next.js 15** + **Supabase Auth/Storage** + **PostgreSQL (Prisma 7)** + PDF plan viewer (Stage 1) + **field room / estimate / print** path above.

**Also delivered:** relational schema, org/project/plan set/sheet model, authenticated shell, project CRUD, PDF upload, per-sheet viewer.

**Still later:** full plan-PDF takeoff drawing tools, as-built overlay, formal proposal branding.

---

## Prerequisites

- **Node 20+**
- For **local Supabase**: [Docker Desktop](https://docs.docker.com/desktop/)
- For **field scanning**: Mac + Xcode + LiDAR iPad (see iOS README)

---

## Setup

→ **[`docs/SETUP-SUPABASE.md`](docs/SETUP-SUPABASE.md)**

```powershell
cd "C:\Projects\Contractor take off estimator"
npm install
npm run setup:local
npx prisma migrate deploy
npm run dev
```

Create an Auth user in Supabase Studio before `/login`.

---

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production |
| `npm run test` | Vitest |
| `npm run setup:local` | Local Supabase + migrate + seed |
| `npm run db:migrate` | Prisma migrate |

---

## Field API

- `GET/POST /api/field/projects`
- `GET/POST/DELETE /api/field/rooms`
- `GET /api/field/estimate?projectId=`
- `GET/PATCH /api/field/rates`

Auth: `Authorization: Bearer <supabase_access_token>`

---

## License

Proprietary.
