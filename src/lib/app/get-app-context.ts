import { db } from "@/lib/db";
import { getUser } from "@/lib/supabase/server";

export type AppContext = {
  userId: string;
  email: string;
  orgId: string;
  orgName: string;
  orgSlug: string;
};

/**
 * Resolves the current user and default organization (first membership).
 * Use from Server Components in the authenticated app group.
 */
export async function getAppContext(): Promise<AppContext | null> {
  if (process.env.SUPABASE_AUTH_BYPASS === "1" && process.env.DEV_BYPASS_USER_ID) {
    const m = await db.organizationMember.findFirst({
      where: { userId: process.env.DEV_BYPASS_USER_ID },
      include: { organization: true, user: true },
    });
    if (!m) {
      return null;
    }
    return {
      userId: m.userId,
      email: m.user.email,
      orgId: m.organizationId,
      orgName: m.organization.name,
      orgSlug: m.organization.slug,
    };
  }
  const { user } = await getUser();
  if (!user) {
    return null;
  }
  const member = await db.organizationMember.findFirst({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
    include: { organization: true, user: true },
  });
  if (!member) {
    return null;
  }
  return {
    userId: user.id,
    email: user.email ?? "",
    orgId: member.organizationId,
    orgName: member.organization.name,
    orgSlug: member.organization.slug,
  };
}
