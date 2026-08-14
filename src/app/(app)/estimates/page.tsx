import Link from "next/link";
import { getAppContext } from "@/lib/app/get-app-context";
import { db } from "@/lib/db";
import { buildRoughBid, roomsFromDb } from "@/lib/estimate/rough-bid";
import { getOrCreateDefaultRates } from "@/lib/estimate/rates";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default async function EstimatesPage() {
  const ctx = await getAppContext();
  if (!ctx) return null;

  const rates = await getOrCreateDefaultRates(ctx.orgId);
  const projects = await db.project.findMany({
    where: { organizationId: ctx.orgId },
    include: {
      rooms: { include: { openings: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  const rows = projects
    .map((p) => ({ project: p, bid: buildRoughBid(roomsFromDb(p.rooms), rates) }))
    .filter((r) => r.project.rooms.length > 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-foreground/90 text-lg font-semibold tracking-tight">Estimates</h1>
          <p className="text-muted-foreground text-xs">
            Rough paint + flooring bids from field room scans. Edit rates under Pricing.
          </p>
        </div>
        <Link href="/pricing" className={cn(buttonVariants({ variant: "outline" }))}>
          Field bid rates
        </Link>
      </div>

      {rows.length === 0 ? (
        <Card className="max-w-lg border-dashed">
          <CardHeader>
            <CardTitle className="text-sm">No estimates yet</CardTitle>
            <CardDescription className="text-xs">
              Scan or add rooms on a project Field job page. Totals appear here automatically.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="space-y-3">
          {rows.map(({ project, bid }) => (
            <Card key={project.id}>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-sm">{project.name}</CardTitle>
                  <div className="flex gap-2">
                    <Link
                      href={`/projects/${project.id}/field`}
                      className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                    >
                      Open
                    </Link>
                    <Link
                      href={`/projects/${project.id}/print`}
                      target="_blank"
                      className={cn(buttonVariants({ size: "sm" }))}
                    >
                      Print
                    </Link>
                  </div>
                </div>
                <CardDescription className="text-xs">
                  {project.rooms.length} room type(s) · {bid.totals.flooringSf.toLocaleString()} SF floor · ~
                  {bid.totals.hours} hr
                </CardDescription>
              </CardHeader>
              <CardContent className="text-sm">
                <p className="text-lg font-semibold tabular-nums">${bid.totals.grand.toLocaleString()}</p>
                <p className="text-muted-foreground text-xs">
                  Materials ${bid.totals.material.toLocaleString()} · Labor ${bid.totals.labor.toLocaleString()}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
