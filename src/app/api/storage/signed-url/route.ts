import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getUser } from "@/lib/supabase/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { db } from "@/lib/db";

const q = z.object({
  key: z.string().min(1),
  organizationId: z.string().min(1),
});

const BUCKET = "plan-pdfs";

export async function GET(request: NextRequest) {
  let userId: string;
  if (process.env.SUPABASE_AUTH_BYPASS === "1" && process.env.DEV_BYPASS_USER_ID) {
    userId = process.env.DEV_BYPASS_USER_ID;
  } else {
    const { user } = await getUser();
    if (!user) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
    userId = user.id;
  }
  const { searchParams } = new URL(request.url);
  const parsed = q.safeParse({
    key: searchParams.get("key") ?? "",
    organizationId: searchParams.get("organizationId") ?? "",
  });
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const m = await db.organizationMember.findFirst({ where: { userId, organizationId: parsed.data.organizationId } });
  if (!m) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  if (!parsed.data.key.startsWith(`${parsed.data.organizationId}/`)) {
    return NextResponse.json({ error: "invalid key" }, { status: 400 });
  }
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(parsed.data.key, 60 * 30);
  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? "sign failed" }, { status: 500 });
  }
  return NextResponse.json({ url: data.signedUrl });
}
