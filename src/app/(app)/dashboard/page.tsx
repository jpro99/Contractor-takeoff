import Link from "next/link";
import { getAppContext } from "@/lib/app/get-app-context";
import { db } from "@/lib/db";
import { buildRoughBid, roomsFromDb } from "@/lib/estimate/rough-bid";
import { getOrCreateDefaultRates } from "@/lib/estimate/rates";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default async function DashboardPage() {
  const ctx = await getAppContext();
  if (!ctx) return null;

  const [projectCount, roomCount, rates, projects] = await Promise.all([
    db.project.count({ where: { organizationId: ctx.orgId } }),
    db.room.count({ where: { project: { organizationId: ctx.orgId } } }),
    getOrCreateDefaultRates(ctx.orgId),
    db.project.findMany({
      where: { organizationId: ctx.orgId },
      include: { rooms: { include: { openings: true } } },
      orderBy: { updatedAt: "desc" },
      take: 8,
    }),
  ]);

  const withRooms = projects.filter((p) => p.rooms.length > 0);
  const totalSf = withRooms.reduce((s, p) => s + buildRoughBid(roomsFromDb(p.rooms), rates).totals.flooringSf, 0);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-foreground/90 text-lg font-semibold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground text-xs">
          Field scans sync from the iPad. Office review, rates, and print packets live here.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Jobs</CardTitle>
            <CardDescription className="text-2xl font-semibold tabular-nums text-foreground">
              {projectCount}
            </CardDescription>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Rooms scanned</CardTitle>
            <CardDescription className="text-2xl font-semibold tabular-nums text-foreground">
              {roomCount}
            </CardDescription>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Floor SF (open jobs)</CardTitle>
            <CardDescription className="text-2xl font-semibold tabular-nums text-foreground">
              {totalSf.toLocaleString()}
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href="/projects" className={cn(buttonVariants())}>
          Projects
        </Link>
        <Link href="/rooms" className={cn(buttonVariants({ variant: "outline" }))}>
          Rooms
        </Link>
        <Link href="/estimates" className={cn(buttonVariants({ variant: "outline" }))}>
          Estimates
        </Link>
        <Link href="/pricing" className={cn(buttonVariants({ variant: "outline" }))}>
          Field rates
        </Link>
      </div>
      <p className="text-muted-foreground text-xs">
        iPad app: see <code className="text-[11px]">ios/ContractorField/README.md</code> — Scan → Save → bid
        syncs here automatically.
      </p>
    </div>
  );
}
