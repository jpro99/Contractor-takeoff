export type WallSeg = { id?: string; lengthFt: number; label?: string };

export type RoomQuantities = {
  id: string;
  name: string;
  floor?: string | null;
  quantityMultiplier: number;
  grossAreaSqft: number;
  wallPaintSf: number;
  ceilingPaintSf: number;
  wallLinearFt: number;
  doorCount: number;
  windowCount: number;
  openingCount: number;
};

export type BidRates = {
  flooringMaterialPerSf: number;
  flooringLaborPerSf: number;
  flooringWastePct: number;
  paintWallMaterialPerSf: number;
  paintWallLaborPerSf: number;
  paintCeilingMaterialPerSf: number;
  paintCeilingLaborPerSf: number;
  paintWastePct: number;
  flooringHoursPer100Sf: number;
  paintHoursPer100Sf: number;
  laborHourlyBurden: number;
};

export type LineKind = "flooring" | "paint_walls" | "paint_ceiling" | "labor_hours";

export type BidLine = {
  kind: LineKind;
  label: string;
  roomId?: string;
  roomName?: string;
  quantity: number;
  unit: string;
  unitCost: number;
  total: number;
};

export type RoughBid = {
  rooms: RoomQuantities[];
  lines: BidLine[];
  totals: {
    flooringSf: number;
    wallPaintSf: number;
    ceilingPaintSf: number;
    wallLinearFt: number;
    doorCount: number;
    material: number;
    labor: number;
    hours: number;
    grand: number;
  };
};

export function derivePaintAreas(input: {
  areaSf: number;
  wallLinearFt: number;
  ceilingHeightFt: number;
  doorCount: number;
  windowCount: number;
  openingCount: number;
}): { wallPaintSf: number; ceilingPaintSf: number } {
  const doorDeduct = input.doorCount * 21; // ~3x7
  const windowDeduct = input.windowCount * 12; // ~3x4
  const openDeduct = input.openingCount * 20;
  const rawWall = Math.max(0, input.wallLinearFt * input.ceilingHeightFt - doorDeduct - windowDeduct - openDeduct);
  return {
    wallPaintSf: round2(rawWall),
    ceilingPaintSf: round2(input.areaSf),
  };
}

export function effectiveQty(base: number, multiplier: number) {
  return base * Math.max(1, multiplier);
}

export function buildRoughBid(rooms: RoomQuantities[], rates: BidRates): RoughBid {
  const lines: BidLine[] = [];
  let flooringSf = 0;
  let wallPaintSf = 0;
  let ceilingPaintSf = 0;
  let wallLinearFt = 0;
  let doorCount = 0;
  let material = 0;
  let labor = 0;
  let hours = 0;

  for (const room of rooms) {
    const m = Math.max(1, room.quantityMultiplier);
    const floorSf = effectiveQty(room.grossAreaSqft, m);
    const wallSf = effectiveQty(room.wallPaintSf, m);
    const ceilSf = effectiveQty(room.ceilingPaintSf, m);
    const peri = effectiveQty(room.wallLinearFt, m);
    const doors = effectiveQty(room.doorCount, m);

    flooringSf += floorSf;
    wallPaintSf += wallSf;
    ceilingPaintSf += ceilSf;
    wallLinearFt += peri;
    doorCount += doors;

    const floorBuy = floorSf * (1 + rates.flooringWastePct / 100);
    const wallBuy = wallSf * (1 + rates.paintWastePct / 100);
    const ceilBuy = ceilSf * (1 + rates.paintWastePct / 100);

    const floorMat = floorBuy * rates.flooringMaterialPerSf;
    const floorLab = floorBuy * rates.flooringLaborPerSf;
    const wallMat = wallBuy * rates.paintWallMaterialPerSf;
    const wallLab = wallBuy * rates.paintWallLaborPerSf;
    const ceilMat = ceilBuy * rates.paintCeilingMaterialPerSf;
    const ceilLab = ceilBuy * rates.paintCeilingLaborPerSf;

    material += floorMat + wallMat + ceilMat;
    labor += floorLab + wallLab + ceilLab;

    const roomHours =
      (floorBuy / 100) * rates.flooringHoursPer100Sf +
      ((wallBuy + ceilBuy) / 100) * rates.paintHoursPer100Sf;
    hours += roomHours;

    if (floorSf > 0) {
      lines.push({
        kind: "flooring",
        label: `Flooring — ${room.name}`,
        roomId: room.id,
        roomName: room.name,
        quantity: round2(floorBuy),
        unit: "SF",
        unitCost: rates.flooringMaterialPerSf + rates.flooringLaborPerSf,
        total: round2(floorMat + floorLab),
      });
    }
    if (wallSf > 0) {
      lines.push({
        kind: "paint_walls",
        label: `Paint walls — ${room.name}`,
        roomId: room.id,
        roomName: room.name,
        quantity: round2(wallBuy),
        unit: "SF",
        unitCost: rates.paintWallMaterialPerSf + rates.paintWallLaborPerSf,
        total: round2(wallMat + wallLab),
      });
    }
    if (ceilSf > 0) {
      lines.push({
        kind: "paint_ceiling",
        label: `Paint ceiling — ${room.name}`,
        roomId: room.id,
        roomName: room.name,
        quantity: round2(ceilBuy),
        unit: "SF",
        unitCost: rates.paintCeilingMaterialPerSf + rates.paintCeilingLaborPerSf,
        total: round2(ceilMat + ceilLab),
      });
    }
  }

  lines.push({
    kind: "labor_hours",
    label: "Estimated crew hours (paint + flooring)",
    quantity: round2(hours),
    unit: "HR",
    unitCost: rates.laborHourlyBurden,
    total: round2(hours * rates.laborHourlyBurden),
  });

  // Labor $ already in trade lines; hours line is schedule reference — don't double-count into grand
  const grand = round2(material + labor);

  return {
    rooms,
    lines,
    totals: {
      flooringSf: round2(flooringSf),
      wallPaintSf: round2(wallPaintSf),
      ceilingPaintSf: round2(ceilingPaintSf),
      wallLinearFt: round2(wallLinearFt),
      doorCount: round2(doorCount),
      material: round2(material),
      labor: round2(labor),
      hours: round2(hours),
      grand,
    },
  };
}

export function roomsFromDb(
  rows: Array<{
    id: string;
    name: string | null;
    floor: string | null;
    quantityMultiplier: number;
    grossAreaSqft: number | null;
    wallPaintSf: number | null;
    ceilingPaintSf: number | null;
    wallLinearFt: number | null;
    openings: Array<{ type: string; count: number }>;
  }>,
): RoomQuantities[] {
  return rows.map((r) => {
    const doorCount = r.openings.filter((o) => o.type === "door").reduce((s, o) => s + o.count, 0);
    const windowCount = r.openings.filter((o) => o.type === "window").reduce((s, o) => s + o.count, 0);
    const openingCount = r.openings.filter((o) => o.type === "opening").reduce((s, o) => s + o.count, 0);
    return {
      id: r.id,
      name: r.name?.trim() || "Untitled room",
      floor: r.floor,
      quantityMultiplier: r.quantityMultiplier,
      grossAreaSqft: r.grossAreaSqft ?? 0,
      wallPaintSf: r.wallPaintSf ?? 0,
      ceilingPaintSf: r.ceilingPaintSf ?? r.grossAreaSqft ?? 0,
      wallLinearFt: r.wallLinearFt ?? 0,
      doorCount,
      windowCount,
      openingCount,
    };
  });
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}
