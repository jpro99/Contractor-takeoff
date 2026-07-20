/**
 * Best-effort parse of common architectural scale notations to a real-world "feet per PDF point" style ratio.
 * PDF user space: 1 unit = 1/72". Returns feet per 1 document unit (1/72") for imperial, or null if not recognized.
 * Stage 2 will expand with metric and richer parsing; this is a typed placeholder for tests.
 */
export function tryParseImperialScaleRatio(text: string): { feetPerPoint: number; label: string } | null {
  const t = text.trim();
  // e.g. 1/4" = 1'-0"  => 1/4" on plan = 12" real => 0.25" plan = 12" real
  const m = t.match(/^1\/(\d+)"\s*=\s*1['']-0"$/i);
  if (m) {
    const den = Number(m[1]);
    if (!Number.isFinite(den) || den <= 0) {
      return null;
    }
    // 1/den" on plan = 1' run => 1" on plan = den feet real
    const realFeetPerPlanInch = den;
    const feetPerPoint = realFeetPerPlanInch / 72;
    return { feetPerPoint, label: `1/${den}"=1'0\"` };
  }
  return null;
}
