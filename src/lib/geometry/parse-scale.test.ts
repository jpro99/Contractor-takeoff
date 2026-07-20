import { describe, expect, it } from "vitest";
import { tryParseImperialScaleRatio } from "./parse-scale";

describe("tryParseImperialScaleRatio", () => {
  it("parses 1/4 in = 1-0 for feet per point", () => {
    const r = tryParseImperialScaleRatio(`1/4" = 1'-0"`);
    expect(r).not.toBeNull();
    if (!r) {
      return;
    }
    // 1" on plan = 4' => 1 point = 4/72 ft
    expect(r.feetPerPoint).toBeCloseTo(4 / 72, 5);
  });
  it("returns null for unknown", () => {
    expect(tryParseImperialScaleRatio("scale unknown")).toBeNull();
  });
});
