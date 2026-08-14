# Contractor Field (iPad)

Apple-simple LiDAR room scanning for contractors. Uses **RoomPlan** — walk in, tap **Scan room**, review dimensions, save to the job, get a rough paint/flooring bid, share/print.

## Requirements

- Mac with Xcode 15+
- **iPad Pro with LiDAR** (2020+) or iPhone Pro with LiDAR (RoomPlan will not run in Simulator)
- Apple Developer account (you already have this)
- Backend from this monorepo deployed (Vercel) or local tunnel

## One-time setup on Mac

```bash
cd ios/ContractorField
brew install xcodegen   # if needed
xcodegen generate
open ContractorField.xcodeproj
```

In Xcode:

1. Select the **ContractorField** target → **Signing & Capabilities** → choose your Team  
2. Set bundle id if needed (`com.jpro99.contractorfield`)  
3. Plug in iPad → Run  

## First launch on iPad

1. Enter your **Vercel API base** (e.g. `https://contractor-takeoff-9gn6.vercel.app`)  
2. Enter **Supabase URL** + **anon key** (same as web `.env`)  
3. Sign in with the same email/password as the web app  
4. Create a **Job** → tap **Scan room** → turn slowly → **Done** → **Save to job**  
5. Repeat for each room (use **Multiply ×** for hotel room types)  
6. **Refresh bid** → **Print / Share**  
7. On computer/web: **Projects → Field job → Print packet** for full room maps + estimate PDF  

## API used by the app

| Method | Path | Purpose |
| --- | --- | --- |
| GET/POST | `/api/field/projects` | List / create jobs |
| GET/POST/DELETE | `/api/field/rooms` | Sync scanned rooms |
| GET | `/api/field/estimate?projectId=` | Rough paint/flooring bid |
| GET/PATCH | `/api/field/rates` | Bid rate card |

Auth: `Authorization: Bearer <supabase_access_token>`

## Notes

- Accuracy is RoomPlan / LiDAR class (~cm). Always review walls before saving.  
- Simulator cannot scan — use a physical LiDAR device.  
- Office web app stays in sync after **Save to job**.
