import Link from "next/link";
import { notFound } from "next/navigation";
import { getAppContext } from "@/lib/app/get-app-context";
import { db } from "@/lib/db";
import { PdfPlanViewer } from "@/components/plan/pdf-plan-viewer";
import { TakeoffStatusBar } from "@/components/plan/takeoff-status-bar";

type Props = { params: Promise<{ projectId: string; planSetId: string; sheetId: string }> };

export default async function TakeoffSheetPage({ params }: Props) {
  const { projectId, planSetId, sheetId } = await params;
  const ctx = await getAppContext();
  if (!ctx) {
    return null;
  }
  const row = await db.planSheet.findFirst({
    where: { id: sheetId, planSet: { id: planSetId, project: { id: projectId, organizationId: ctx.orgId } } },
    include: { planSet: { include: { project: true } } },
  });
  if (!row) {
    notFound();
  }
  return (
    <div className="bg-background/50 flex h-[min(100vh-6rem,900px)] min-h-[480px] flex-1 flex-col overflow-hidden rounded-lg border border-border/50">
      <div className="text-muted-foreground border-border/50 flex shrink-0 items-center border-b px-2 py-1.5 text-[10px]">
        <Link className="hover:underline" href="/projects">
          Projects
        </Link>
        <span className="px-0.5">/</span>
        <Link className="hover:underline" href={`/projects/${projectId}`}>
          {row.planSet.project.name}
        </Link>
        <span className="px-0.5">/</span>
        <Link className="hover:underline" href={`/projects/${projectId}/plan-sets/${planSetId}`}>
          Plans
        </Link>
        <span className="px-0.5">/</span>
        <span>Sheet {row.pageIndex + 1}</span>
      </div>
      <div className="min-h-0 min-w-0 flex-1">
        <PdfPlanViewer
          organizationId={ctx.orgId}
          storageKey={row.planSet.sourceObjectKey}
          pageNumber={row.pageIndex + 1}
          sheetLabel={row.name}
          isCalibrated={row.isCalibrated}
        />
      </div>
      <TakeoffStatusBar isCalibrated={row.isCalibrated} />
    </div>
  );
}
