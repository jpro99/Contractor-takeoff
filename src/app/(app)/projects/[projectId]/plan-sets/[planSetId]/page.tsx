import Link from "next/link";
import { notFound } from "next/navigation";
import { getAppContext } from "@/lib/app/get-app-context";
import { db } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

type Props = { params: Promise<{ projectId: string; planSetId: string }> };

export default async function PlanSetPage({ params }: Props) {
  const { projectId, planSetId } = await params;
  const ctx = await getAppContext();
  if (!ctx) {
    return null;
  }
  const set = await db.planSet.findFirst({
    where: { id: planSetId, project: { id: projectId, organizationId: ctx.orgId } },
    include: { sheets: { orderBy: { pageIndex: "asc" } }, project: true },
  });
  if (!set) {
    notFound();
  }
  return (
    <div className="space-y-4">
      <div className="text-muted-foreground text-xs">
        <Link href="/projects" className="hover:underline">
          Projects
        </Link>
        <span className="px-1">/</span>
        <Link href={`/projects/${projectId}`} className="hover:underline">
          {set.project.name}
        </Link>
        <span className="px-1">/</span>
        <span>Plan set</span>
      </div>
      <div>
        <h1 className="text-foreground/90 text-lg font-semibold tracking-tight">{set.name}</h1>
        <p className="text-muted-foreground text-xs">
          {set.pageCount} sheets · {set.sourceFileName} · ed. {set.edition}
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-[1fr,280px]">
        <Card className="border-border/50 bg-card/20">
          <CardHeader className="py-3">
            <CardTitle className="text-sm">Sheets</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ul className="divide-border/50 divide-y">
              {set.sheets.map((sh) => (
                <li key={sh.id}>
                  <Link
                    className="hover:bg-muted/5 block px-4 py-2.5 text-left text-sm"
                    href={`/projects/${projectId}/plan-sets/${planSetId}/sheets/${sh.id}`}
                  >
                    <span className="font-medium">
                      {sh.name ?? `Page ${sh.pageIndex + 1}`}
                    </span>
                    {sh.isCalibrated ? (
                      <Badge variant="secondary" className="ms-2 text-[10px]">
                        Calibrated
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-destructive/90 ms-2 text-[10px]">
                        Uncalibrated
                      </Badge>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <div className="text-muted-foreground space-y-3 text-xs">
          <p className="text-foreground/80 font-medium">OCR &amp; scale (Stage 2)</p>
          <p>Title block extraction, printed scale notes, and sheet metadata will show here with confidence chips.</p>
          <Separator />
          <p className="text-foreground/80 font-medium">Revision / compare (Stage 2+)</p>
          <p>Re-upload newer PDFs to flag quantity deltas and revision markers.</p>
        </div>
      </div>
    </div>
  );
}
