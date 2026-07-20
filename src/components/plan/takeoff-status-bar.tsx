import { Ruler, TriangleAlert } from "lucide-react";

type Props = { isCalibrated: boolean };

export function TakeoffStatusBar({ isCalibrated }: Props) {
  return (
    <footer className="bg-card/30 border-border/50 flex h-8 shrink-0 items-center justify-between border-t px-2 text-[10px]">
      <div className="text-muted-foreground flex items-center gap-1.5">
        <Ruler className="h-3 w-3 opacity-70" aria-hidden />
        <span>Doc · PDF points · cal → real units (Stage 2)</span>
      </div>
      <div className="flex items-center gap-1.5">
        {isCalibrated ? (
          <span className="text-emerald-500/90 font-medium">Calibrated</span>
        ) : (
          <>
            <TriangleAlert className="text-amber-500/90 h-3.5 w-3.5" />
            <span className="text-amber-600/90">Uncalibrated — first measurement in under 60s after you confirm scale (coming)</span>
          </>
        )}
      </div>
    </footer>
  );
}
