import { Plus } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getAppContext } from "@/lib/app/get-app-context";
import { db } from "@/lib/db";
import { ProjectListRow } from "./ui/project-list-row";

export default async function ProjectsPage() {
  const ctx = await getAppContext();
  if (!ctx) {
    return null;
  }
  const list = await db.project.findMany({
    where: { organizationId: ctx.orgId },
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { planSets: true, estimateScenarios: true } } },
  });
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-foreground/90 text-lg font-semibold tracking-tight">Projects</h1>
          <p className="text-muted-foreground text-xs">Workspace for plans, takeoffs, and estimates.</p>
        </div>
        <Link
          href="/projects/new"
          className={cn(buttonVariants({ size: "sm" }), "inline-flex gap-1.5 text-xs")}
        >
          <Plus className="h-3.5 w-3.5" />
          New project
        </Link>
      </div>
      {list.length === 0 ? (
        <div className="max-w-sm space-y-3">
          <p className="text-muted-foreground text-sm">You do not have any projects yet. Create the first one.</p>
          <Link href="/projects/new" className={cn(buttonVariants(), "text-xs")}>
            Create first project
          </Link>
        </div>
      ) : (
        <ul className="space-y-1.5">
          {list.map((p) => (
            <li key={p.id}>
              <ProjectListRow project={p} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
