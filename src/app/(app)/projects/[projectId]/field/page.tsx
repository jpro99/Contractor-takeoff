import Link from "next/link";
import { notFound } from "next/navigation";
import { getAppContext } from "@/lib/app/get-app-context";
import { db } from "@/lib/db";
import { buildRoughBid, roomsFromDb } from "@/lib/estimate/rough-bid";
import { getOrCreateDefaultRates } from "@/lib/estimate/rates";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ManualRoomForm } from "./ui/manual-room-form";

type Props = { params: Promise<{ projectId: string }> };

export default async function FieldJobPage({ params }: Props) {
  const { projectId } = await params;
  const ctx = await getAppContext();
  if (!ctx) return null;

  const project = await db.project.findFirst({
    where: { id: projectId, organizationId: ctx.orgId },
    include: {
      rooms: {
        include: { openings: true },
        orderBy: [{ sortIndex: "asc" }, { createdAt: "asc" }],
      },
    },
  });
  if (!project) notFound();

  const rates = await getOrCreateDefaultRates(ctx.orgId);
  const bid = buildRoughBid(roomsFromDb(project.rooms), rates);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-muted-foreground text-xs">
            <Link href={`/projects/${project.id}`} className="hover:underline">
              ← {project.name}
            </Link>
          </p>
          <h1 className="text-foreground/90 text-lg font-semibold tracking-tight">Field job</h1>
          <p className="text-muted-foreground text-xs">
            Multi-room dimensions for paint, flooring, and remodel bidding. Prefer iPad scan; manual entry works too.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href={`/projects/${project.id}/print`} target="_blank" className={cn(buttonVariants())}>
            Print maps + estimate
          </Link>
          <Link href="/estimates" className={cn(buttonVariants({ variant: "outline" }))}>
            All estimates
          </Link>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Floor SF</CardTitle>
            <CardDescription className="text-2xl font-semibold tabular-nums text-foreground">
              {bid.totals.flooringSf.toLocaleString()}
            </CardDescription>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Wall paint SF</CardTitle>
            <CardDescription className="text-2xl font-semibold tabular-nums text-foreground">
              {bid.totals.wallPaintSf.toLocaleString()}
            </CardDescription>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Rough bid</CardTitle>
            <CardDescription className="text-2xl font-semibold tabular-nums text-foreground">
              ${bid.totals.grand.toLocaleString()}
            </CardDescription>
          </CardHeader>
          <CardContent className="text-muted-foreground text-xs">
            ~{bid.totals.hours} crew hours · materials ${bid.totals.material.toLocaleString()} · labor $
            {bid.totals.labor.toLocaleString()}
          </CardContent>
        </Card>
      </div>

      <section className="space-y-2">
        <h2 className="text-sm font-medium">Rooms</h2>
        {project.rooms.length === 0 ? (
          <p className="text-muted-foreground text-xs">No rooms yet. Scan on iPad or add manually below.</p>
        ) : (
          <ul className="border-border/50 divide-border/50 divide-y rounded-md border">
            {project.rooms.map((r) => {
              const walls = Array.isArray(r.wallsJson)
                ? (r.wallsJson as Array<{ lengthFt: number; label?: string }>)
                : [];
              return (
                <li key={r.id} className="space-y-1 px-3 py-3 text-sm">
                  <div className="flex flex-wrap justify-between gap-2 font-medium">
                    <span>
                      {r.name}
                      {r.quantityMultiplier > 1 ? ` × ${r.quantityMultiplier}` : ""}
                    </span>
                    <span className="text-muted-foreground text-xs font-normal">
                      {(r.grossAreaSqft ?? 0).toFixed(1)} SF floor
                    </span>
                  </div>
                  {walls.length > 0 ? (
                    <p className="text-muted-foreground text-xs">
                      Walls:{" "}
                      {walls.map((w, i) => `${w.label ?? `W${i + 1}`} ${w.lengthFt.toFixed(2)}'`).join(" · ")}
                    </p>
                  ) : null}
                  <p className="text-muted-foreground text-xs">
                    Perimeter {(r.wallLinearFt ?? 0).toFixed(1)} LF · ceiling {(r.ceilingHeightFt ?? 8).toFixed(1)}′ ·
                    doors {r.openings.filter((o) => o.type === "door").reduce((s, o) => s + o.count, 0)}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-medium">Add room (manual)</h2>
        <ManualRoomForm projectId={project.id} />
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-medium">Rough estimate lines</h2>
        <ul className="border-border/50 divide-border/50 max-w-2xl divide-y rounded-md border text-sm">
          {bid.lines
            .filter((l) => l.kind !== "labor_hours")
            .map((l, i) => (
              <li key={`${l.label}-${i}`} className="flex justify-between gap-3 px-3 py-2">
                <span>
                  {l.label}
                  <span className="text-muted-foreground">
                    {" "}
                    · {l.quantity} {l.unit}
                  </span>
                </span>
                <span className="tabular-nums">${l.total.toLocaleString()}</span>
              </li>
            ))}
          <li className="flex justify-between gap-3 px-3 py-2 font-medium">
            <span>Total (materials + install labor)</span>
            <span className="tabular-nums">${bid.totals.grand.toLocaleString()}</span>
          </li>
          <li className="text-muted-foreground flex justify-between gap-3 px-3 py-2 text-xs">
            <span>Estimated crew hours</span>
            <span>{bid.totals.hours} hr</span>
          </li>
        </ul>
        <p className="text-muted-foreground text-xs">
          Rates from Pricing → Field bid rates. Adjust there for your material and labor numbers.
        </p>
      </section>
    </div>
  );
}
