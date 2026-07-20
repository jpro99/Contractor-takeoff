import Link from "next/link";
import { FileText, FolderOpen, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAppContext } from "@/lib/app/get-app-context";
import { db } from "@/lib/db";

export default async function DashboardPage() {
  const ctx = await getAppContext();
  if (!ctx) {
    return null;
  }
  const [projects, aiPending, openTasks] = await Promise.all([
    db.project.findMany({
      where: { organizationId: ctx.orgId },
      orderBy: { updatedAt: "desc" },
      take: 8,
    }),
    db.aiJob.count({ where: { status: { in: ["PENDING", "RUNNING"] } } }),
    db.task.count({ where: { project: { organizationId: ctx.orgId }, status: "OPEN" } }),
  ]);
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-foreground/90 text-lg font-semibold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground text-xs">Recent work, takeoffs, and automations in your org.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Cell icon={FolderOpen} label="Active projects" value={projects.length} sub="in this org" />
        <Cell icon={Sparkles} label="AI jobs queued" value={aiPending} sub="OCR & detection" />
        <Cell icon={FileText} label="Open tasks" value={openTasks} sub="across team" />
      </div>
      <Card className="border-border/60 bg-card/30">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 py-3">
          <CardTitle className="text-sm font-medium">Recent projects</CardTitle>
          <Link href="/projects" className="text-primary text-xs font-medium">
            All projects
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          {projects.length === 0 ? (
            <p className="text-muted-foreground p-4 text-xs">No projects yet. Create one and upload a plan set.</p>
          ) : (
            <ul className="divide-border/60 divide-y">
              {projects.map((p) => (
                <li key={p.id} className="hover:bg-muted/5">
                  <Link
                    href={`/projects/${p.id}`}
                    className="flex items-center justify-between gap-2 px-4 py-2.5 text-left text-sm"
                  >
                    <span className="min-w-0 font-medium tracking-tight">{p.name}</span>
                    <Badge variant="secondary" className="shrink-0 text-[10px]">
                      {p.status}
                    </Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Cell({ icon: Icon, label, value, sub }: { icon: React.ElementType; label: string; value: number; sub: string }) {
  return (
    <div className="bg-card/40 border-border/50 flex items-start gap-3 rounded-lg border p-3.5">
      <Icon className="text-muted-foreground mt-0.5 h-4 w-4" />
      <div>
        <p className="text-muted-foreground text-[10px] font-medium uppercase tracking-wide">{label}</p>
        <p className="text-xl font-semibold tabular-nums leading-none">{value}</p>
        <p className="text-muted-foreground text-[10px]">{sub}</p>
      </div>
    </div>
  );
}
