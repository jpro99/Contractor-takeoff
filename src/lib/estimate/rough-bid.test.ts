import { describe, expect, it } from "vitest";
import { buildRoughBid, derivePaintAreas } from "./rough-bid";

const rates = {
  flooringMaterialPerSf: 3,
  flooringLaborPerSf: 2,
  flooringWastePct: 10,
  paintWallMaterialPerSf: 0.5,
  paintWallLaborPerSf: 1,
  paintCeilingMaterialPerSf: 0.4,
  paintCeilingLaborPerSf: 0.8,
  paintWastePct: 10,
  flooringHoursPer100Sf: 4,
  paintHoursPer100Sf: 3,
  laborHourlyBurden: 60,
};

describe("derivePaintAreas", () => {
  it("deducts doors and windows from wall paint", () => {
    const r = derivePaintAreas({
      areaSf: 200,
      wallLinearFt: 60,
      ceilingHeightFt: 8,
      doorCount: 1,
      windowCount: 1,
      openingCount: 0,
    });
    expect(r.ceilingPaintSf).toBe(200);
    expect(r.wallPaintSf).toBe(60 * 8 - 21 - 12);
  });
});

describe("buildRoughBid", () => {
  it("rolls up multi-room with multiplier", () => {
    const bid = buildRoughBid(
      [
        {
          id: "1",
          name: "Guest 101",
          quantityMultiplier: 2,
          grossAreaSqft: 100,
          wallPaintSf: 300,
          ceilingPaintSf: 100,
          wallLinearFt: 40,
          doorCount: 1,
          windowCount: 0,
          openingCount: 0,
        },
      ],
      rates,
    );
    expect(bid.totals.flooringSf).toBe(200);
    expect(bid.totals.grand).toBeGreaterThan(0);
  });
});
