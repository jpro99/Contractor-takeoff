import { db } from "@/lib/db";
import type { BidRates } from "@/lib/estimate/rough-bid";

export async function getOrCreateDefaultRates(organizationId: string): Promise<BidRates & { id: string; name: string }> {
  let card = await db.bidRateCard.findFirst({
    where: { organizationId, isDefault: true },
    orderBy: { createdAt: "asc" },
  });
  if (!card) {
    card = await db.bidRateCard.create({
      data: { organizationId, name: "Default field rates", isDefault: true },
    });
  }
  return {
    id: card.id,
    name: card.name,
    flooringMaterialPerSf: card.flooringMaterialPerSf,
    flooringLaborPerSf: card.flooringLaborPerSf,
    flooringWastePct: card.flooringWastePct,
    paintWallMaterialPerSf: card.paintWallMaterialPerSf,
    paintWallLaborPerSf: card.paintWallLaborPerSf,
    paintCeilingMaterialPerSf: card.paintCeilingMaterialPerSf,
    paintCeilingLaborPerSf: card.paintCeilingLaborPerSf,
    paintWastePct: card.paintWastePct,
    flooringHoursPer100Sf: card.flooringHoursPer100Sf,
    paintHoursPer100Sf: card.paintHoursPer100Sf,
    laborHourlyBurden: card.laborHourlyBurden,
  };
}
