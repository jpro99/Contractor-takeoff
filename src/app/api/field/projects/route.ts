import { NextRequest, NextResponse } from "next/server";
import { resolveApiSession } from "@/lib/auth/api-session";
import { db } from "@/lib/db";

/** Field app: list jobs + create job */
export async function GET(request: NextRequest) {
  const session = await resolveApiSession(request);
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const projects = await db.project.findMany({
    where: { organizationId: session.orgId },
    orderBy: { updatedAt: "desc" },
    include: {
      _count: { select: { rooms: true } },
      rooms: {
        select: { grossAreaSqft: true, quantityMultiplier: true },
      },
    },
  });

  return NextResponse.json({
    orgId: session.orgId,
    projects: projects.map((p) => {
      const totalSf = p.rooms.reduce(
        (s, r) => s + (r.grossAreaSqft ?? 0) * Math.max(1, r.quantityMultiplier),
        0,
      );
      return {
        id: p.id,
        name: p.name,
        clientName: p.clientName,
        jobNumber: p.jobNumber,
        status: p.status,
        roomCount: p._count.rooms,
        totalFloorSf: Math.round(totalSf * 100) / 100,
        updatedAt: p.updatedAt,
      };
    }),
  });
}

export async function POST(request: NextRequest) {
  const session = await resolveApiSession(request);
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await request.json()) as { name?: string; clientName?: string };
  if (!body.name?.trim()) {
    return NextResponse.json({ error: "name required" }, { status: 400 });
  }
  const p = await db.project.create({
    data: {
      organizationId: session.orgId,
      name: body.name.trim(),
      clientName: body.clientName?.trim() || null,
      status: "BIDDING",
    },
  });
  return NextResponse.json({ id: p.id, name: p.name }, { status: 201 });
}
