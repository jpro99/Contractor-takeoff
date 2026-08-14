import { createClient } from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getUser } from "@/lib/supabase/server";

export type ApiSession = {
  userId: string;
  email: string;
  orgId: string;
};

/**
 * Resolves the caller from cookie session, Bearer access token (iPad), or auth bypass.
 */
export async function resolveApiSession(request: NextRequest): Promise<ApiSession | null> {
  if (process.env.SUPABASE_AUTH_BYPASS === "1" && process.env.DEV_BYPASS_USER_ID) {
    const m = await db.organizationMember.findFirst({
      where: { userId: process.env.DEV_BYPASS_USER_ID },
      include: { user: true },
      orderBy: { createdAt: "asc" },
    });
    if (!m) return null;
    return { userId: m.userId, email: m.user.email, orgId: m.organizationId };
  }

  const auth = request.headers.get("authorization");
  if (auth?.startsWith("Bearer ")) {
    const token = auth.slice(7).trim();
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (url && key && token) {
      const supabase = createClient(url, key, {
        global: { headers: { Authorization: `Bearer ${token}` } },
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data } = await supabase.auth.getUser(token);
      if (data.user) {
        const m = await db.organizationMember.findFirst({
          where: { userId: data.user.id },
          include: { user: true },
          orderBy: { createdAt: "asc" },
        });
        if (m) {
          return { userId: m.userId, email: m.user.email, orgId: m.organizationId };
        }
      }
    }
  }

  const { user } = await getUser();
  if (!user) return null;
  const m = await db.organizationMember.findFirst({
    where: { userId: user.id },
    include: { user: true },
    orderBy: { createdAt: "asc" },
  });
  if (!m) return null;
  return { userId: m.userId, email: m.user.email, orgId: m.organizationId };
}

export async function assertProjectAccess(orgId: string, projectId: string) {
  return db.project.findFirst({
    where: { id: projectId, organizationId: orgId },
  });
}
