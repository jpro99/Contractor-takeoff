import Link from "next/link";
import { notFound } from "next/navigation";
import { getAppContext } from "@/lib/app/get-app-context";
import { db } from "@/lib/db";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PlanSetUpload } from "./ui/plan-set-upload";

type Props = { params: Promise<{ projectId: string }> };

export default async function ProjectDetailPage({ params }: Props) {
  const { projectId } = await params;
  const ctx = await getAppContext();
  if (!ctx) {
    return null;
  }
  const project = await db.project.findFirst({
    where: { id: projectId, organizationId: ctx.orgId },
    include: {
      planSets: { orderBy: { createdAt: "desc" } },
      _count: { select: { rooms: true } },
    },
  });
  if (!project) {
    notFound();
  }
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-foreground/90 text-lg font-semibold tracking-tight">{project.name}</h1>
          {project.clientName ? (
            <p className="text-muted-foreground text-sm">{project.clientName}</p>
          ) : null}
          <p className="text-muted-foreground text-xs">Job number: {project.jobNumber ?? "—"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/projects/${project.id}/field`} className={cn(buttonVariants())}>
            Field job ({project._count.rooms} rooms)
          </Link>
          <Link
            href={`/projects/${project.id}/print`}
            target="_blank"
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            Print packet
          </Link>
        </div>
      </div>
      <section className="space-y-2">
        <h2 className="text-foreground/80 text-sm font-medium">Plan sets</h2>
        <PlanSetUpload projectId={project.id} organizationId={ctx.orgId} />
        {project.planSets.length === 0 ? (
          <p className="text-muted-foreground text-xs">No plan sets. Upload a PDF to create sheets.</p>
        ) : (
          <ul className="space-y-1.5">
            {project.planSets.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/projects/${project.id}/plan-sets/${s.id}`}
                  className="border-border/50 bg-card/20 hover:bg-muted/5 block rounded-md border px-3 py-2.5 text-sm"
                >
                  {s.name}
                  <span className="text-muted-foreground text-xs">
                    {" "}
                    · {s.pageCount} pages · {s.sourceFileName}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
