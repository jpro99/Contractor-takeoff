import { NextRequest, NextResponse } from "next/server";
import { assertProjectAccess, resolveApiSession } from "@/lib/auth/api-session";
import { db } from "@/lib/db";
import { buildRoughBid, roomsFromDb } from "@/lib/estimate/rough-bid";
import { getOrCreateDefaultRates } from "@/lib/estimate/rates";

export async function GET(request: NextRequest) {
  const session = await resolveApiSession(request);
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const projectId = request.nextUrl.searchParams.get("projectId");
  if (!projectId) return NextResponse.json({ error: "projectId required" }, { status: 400 });

  const project = await assertProjectAccess(session.orgId, projectId);
  if (!project) return NextResponse.json({ error: "not found" }, { status: 404 });

  const [rooms, rates] = await Promise.all([
    db.room.findMany({
      where: { projectId },
      include: { openings: true },
      orderBy: [{ sortIndex: "asc" }, { createdAt: "asc" }],
    }),
    getOrCreateDefaultRates(session.orgId),
  ]);

  const bid = buildRoughBid(roomsFromDb(rooms), rates);
  return NextResponse.json({
    project: { id: project.id, name: project.name, clientName: project.clientName },
    rates,
    bid,
  });
}
