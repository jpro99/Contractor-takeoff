import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getUser } from "@/lib/supabase/server";
import { db } from "@/lib/db";

const body = z.object({
  organizationId: z.string().min(1),
  name: z.string().min(1).max(200),
  clientName: z.string().max(200).optional(),
});

export async function POST(request: NextRequest) {
  if (process.env.SUPABASE_AUTH_BYPASS === "1" && process.env.DEV_BYPASS_USER_ID) {
    const json: unknown = await request.json();
    const parsed = body.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const m = await db.organizationMember.findFirst({
      where: { userId: process.env.DEV_BYPASS_USER_ID, organizationId: parsed.data.organizationId },
    });
    if (!m) {
      return NextResponse.json({ error: "org not found" }, { status: 403 });
    }
    const p = await db.project.create({
      data: {
        organizationId: parsed.data.organizationId,
        name: parsed.data.name,
        clientName: parsed.data.clientName,
      },
    });
    return NextResponse.json({ id: p.id });
  }
  const { user } = await getUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const json: unknown = await request.json();
  const parsed = body.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const m = await db.organizationMember.findFirst({
    where: { userId: user.id, organizationId: parsed.data.organizationId },
  });
  if (!m) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const p = await db.project.create({
    data: {
      organizationId: parsed.data.organizationId,
      name: parsed.data.name,
      clientName: parsed.data.clientName,
    },
  });
  return NextResponse.json({ id: p.id });
}
