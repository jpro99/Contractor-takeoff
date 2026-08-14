import Link from "next/link";
import { getAppContext } from "@/lib/app/get-app-context";
import { db } from "@/lib/db";
import { buildRoughBid, roomsFromDb } from "@/lib/estimate/rough-bid";
import { getOrCreateDefaultRates } from "@/lib/estimate/rates";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default async function RoomsPage() {
  const ctx = await getAppContext();
  if (!ctx) return null;

  const projects = await db.project.findMany({
    where: { organizationId: ctx.orgId },
    include: {
      rooms: {
        include: { openings: true },
        orderBy: [{ sortIndex: "asc" }, { createdAt: "asc" }],
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  const rates = await getOrCreateDefaultRates(ctx.orgId);
  const withRooms = projects.filter((p) => p.rooms.length > 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-foreground/90 text-lg font-semibold tracking-tight">Rooms & quantities</h1>
          <p className="text-muted-foreground text-xs">
            Field scans from the iPad sync here. Totals include room multipliers (hotel prototypes).
          </p>
        </div>
        <Link href="/projects" className={cn(buttonVariants())}>
          Open projects
        </Link>
      </div>

      {withRooms.length === 0 ? (
        <Card className="max-w-xl border-dashed">
          <CardHeader>
            <CardTitle className="text-sm">No field rooms yet</CardTitle>
            <CardDescription className="text-xs">
              Scan rooms in the Contractor Field iPad app, or open a project and use Field job. Rough paint/flooring
              estimates and print sheets appear after rooms are saved.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="space-y-4">
          {withRooms.map((project) => {
            const bid = buildRoughBid(roomsFromDb(project.rooms), rates);
            return (
              <Card key={project.id}>
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-sm">{project.name}</CardTitle>
                    <div className="flex gap-2">
                      <Link
                        href={`/projects/${project.id}/field`}
                        className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                      >
                        Field job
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
                    {project.rooms.length} room type(s) · Floor SF {bid.totals.flooringSf.toLocaleString()} · Bid $
                    {bid.totals.grand.toLocaleString()}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="divide-border/60 divide-y text-sm">
                    {project.rooms.map((r) => (
                      <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                        <div>
                          <span className="font-medium">{r.name ?? "Untitled"}</span>
                          {r.floor ? <span className="text-muted-foreground text-xs"> · {r.floor}</span> : null}
                          {r.quantityMultiplier > 1 ? (
                            <Badge variant="secondary" className="ml-2 text-[10px]">
                              ×{r.quantityMultiplier}
                            </Badge>
                          ) : null}
                        </div>
                        <div className="text-muted-foreground text-xs">
                          {(r.grossAreaSqft ?? 0).toFixed(1)} SF · walls {(r.wallLinearFt ?? 0).toFixed(1)} LF · paint{" "}
                          {(r.wallPaintSf ?? 0).toFixed(0)} SF
                        </div>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
