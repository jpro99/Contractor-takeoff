import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

type Project = {
  id: string;
  name: string;
  clientName: string | null;
  status: string;
  _count: { planSets: number; estimateScenarios: number };
};

export function ProjectListRow({ project: p }: { project: Project }) {
  return (
    <Link href={`/projects/${p.id}`}>
      <Card className="hover:bg-muted/5 border-border/50 bg-card/20 transition-colors">
        <div className="flex items-center justify-between gap-3 px-3.5 py-3">
          <div className="min-w-0">
            <p className="text-sm font-medium tracking-tight">{p.name}</p>
            {p.clientName ? (
              <p className="text-muted-foreground max-w-md truncate text-xs">{p.clientName}</p>
            ) : null}
          </div>
          <div className="text-muted-foreground flex shrink-0 items-center gap-1.5 text-xs">
            <span className="max-sm:hidden">
              {p._count.planSets} plan {p._count.planSets === 1 ? "set" : "sets"} · {p._count.estimateScenarios} est.
            </span>
            <Badge variant="secondary" className="text-[10px]">
              {p.status}
            </Badge>
            <ChevronRight className="h-3.5 w-3.5" />
          </div>
        </div>
      </Card>
    </Link>
  );
}
