import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { assertProjectAccess, resolveApiSession } from "@/lib/auth/api-session";
import { db } from "@/lib/db";
import { derivePaintAreas } from "@/lib/estimate/rough-bid";

const openingSchema = z.object({
  type: z.enum(["door", "window", "opening"]),
  width: z.number().optional(),
  height: z.number().optional(),
  count: z.number().int().positive().default(1),
  label: z.string().optional(),
});

const wallSchema = z.object({
  id: z.string().optional(),
  lengthFt: z.number().nonnegative(),
  label: z.string().optional(),
});

const upsertBody = z.object({
  projectId: z.string().min(1),
  roomId: z.string().optional(),
  name: z.string().min(1).max(200),
  floor: z.string().max(100).optional().nullable(),
  roomTypeKey: z.string().max(100).optional().nullable(),
  quantityMultiplier: z.number().int().positive().default(1),
  ceilingHeightFt: z.number().positive().default(8),
  grossAreaSqft: z.number().nonnegative(),
  walls: z.array(wallSchema).default([]),
  openings: z.array(openingSchema).default([]),
  notes: z.string().optional().nullable(),
  confirmed: z.boolean().default(true),
  scanPayload: z.unknown().optional(),
});

export async function GET(request: NextRequest) {
  const session = await resolveApiSession(request);
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const projectId = request.nextUrl.searchParams.get("projectId");
  if (!projectId) return NextResponse.json({ error: "projectId required" }, { status: 400 });

  const project = await assertProjectAccess(session.orgId, projectId);
  if (!project) return NextResponse.json({ error: "not found" }, { status: 404 });

  const rooms = await db.room.findMany({
    where: { projectId },
    include: { openings: true },
    orderBy: [{ sortIndex: "asc" }, { createdAt: "asc" }],
  });
  return NextResponse.json({ rooms });
}

export async function POST(request: NextRequest) {
  const session = await resolveApiSession(request);
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const json: unknown = await request.json();
  const parsed = upsertBody.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const data = parsed.data;
  const project = await assertProjectAccess(session.orgId, data.projectId);
  if (!project) return NextResponse.json({ error: "not found" }, { status: 404 });

  const wallLinearFt = data.walls.reduce((s, w) => s + w.lengthFt, 0);
  const doorCount = data.openings.filter((o) => o.type === "door").reduce((s, o) => s + o.count, 0);
  const windowCount = data.openings.filter((o) => o.type === "window").reduce((s, o) => s + o.count, 0);
  const openingCount = data.openings.filter((o) => o.type === "opening").reduce((s, o) => s + o.count, 0);
  const paint = derivePaintAreas({
    areaSf: data.grossAreaSqft,
    wallLinearFt,
    ceilingHeightFt: data.ceilingHeightFt,
    doorCount,
    windowCount,
    openingCount,
  });

  const count = await db.room.count({ where: { projectId: data.projectId } });
  const payload = {
    name: data.name,
    floor: data.floor ?? null,
    roomTypeKey: data.roomTypeKey ?? null,
    quantityMultiplier: data.quantityMultiplier,
    ceilingHeightFt: data.ceilingHeightFt,
    grossAreaSqft: data.grossAreaSqft,
    netAreaSqft: data.grossAreaSqft,
    wallLinearFt,
    perimeterFeet: wallLinearFt,
    wallPaintSf: paint.wallPaintSf,
    ceilingPaintSf: paint.ceilingPaintSf,
    wallsJson: data.walls,
    scanPayloadJson: data.scanPayload ?? undefined,
    notes: data.notes ?? null,
    source: "FIELD_SCAN" as const,
    confirmedAt: data.confirmed ? new Date() : null,
  };

  if (data.roomId) {
    const existing = await db.room.findFirst({
      where: { id: data.roomId, projectId: data.projectId },
    });
    if (!existing) return NextResponse.json({ error: "room not found" }, { status: 404 });
    await db.roomOpening.deleteMany({ where: { roomId: existing.id } });
    const room = await db.room.update({
      where: { id: existing.id },
      data: {
        ...payload,
        openings: {
          create: data.openings.map((o) => ({
            type: o.type,
            width: o.width,
            height: o.height,
            count: o.count,
            label: o.label,
          })),
        },
      },
      include: { openings: true },
    });
    return NextResponse.json({ room });
  }

  const room = await db.room.create({
    data: {
      projectId: data.projectId,
      sortIndex: count,
      ...payload,
      openings: {
        create: data.openings.map((o) => ({
          type: o.type,
          width: o.width,
          height: o.height,
          count: o.count,
          label: o.label,
        })),
      },
    },
    include: { openings: true },
  });
  return NextResponse.json({ room }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const session = await resolveApiSession(request);
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const roomId = request.nextUrl.searchParams.get("roomId");
  if (!roomId) return NextResponse.json({ error: "roomId required" }, { status: 400 });

  const room = await db.room.findFirst({
    where: { id: roomId },
    include: { project: true },
  });
  if (!room || room.project.organizationId !== session.orgId) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  await db.room.delete({ where: { id: roomId } });
  return NextResponse.json({ ok: true });
}
