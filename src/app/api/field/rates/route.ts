import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { resolveApiSession } from "@/lib/auth/api-session";
import { db } from "@/lib/db";
import { getOrCreateDefaultRates } from "@/lib/estimate/rates";

const patchBody = z.object({
  flooringMaterialPerSf: z.number().nonnegative().optional(),
  flooringLaborPerSf: z.number().nonnegative().optional(),
  flooringWastePct: z.number().nonnegative().optional(),
  paintWallMaterialPerSf: z.number().nonnegative().optional(),
  paintWallLaborPerSf: z.number().nonnegative().optional(),
  paintCeilingMaterialPerSf: z.number().nonnegative().optional(),
  paintCeilingLaborPerSf: z.number().nonnegative().optional(),
  paintWastePct: z.number().nonnegative().optional(),
  flooringHoursPer100Sf: z.number().nonnegative().optional(),
  paintHoursPer100Sf: z.number().nonnegative().optional(),
  laborHourlyBurden: z.number().nonnegative().optional(),
});

export async function GET(request: NextRequest) {
  const session = await resolveApiSession(request);
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const rates = await getOrCreateDefaultRates(session.orgId);
  return NextResponse.json({ rates });
}

export async function PATCH(request: NextRequest) {
  const session = await resolveApiSession(request);
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const json: unknown = await request.json();
  const parsed = patchBody.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const current = await getOrCreateDefaultRates(session.orgId);
  const rates = await db.bidRateCard.update({
    where: { id: current.id },
    data: parsed.data,
  });
  return NextResponse.json({ rates });
}
