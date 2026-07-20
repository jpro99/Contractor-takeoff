import type { User as SupabaseUser } from "@supabase/supabase-js";
import { db } from "@/lib/db";
import { OrgRole } from "@prisma/client";

/**
 * Keep Prisma `users` in sync with Supabase Auth on sign-in.
 * Creates a default organization for first-time users (Stage 1 bootstrap).
 */
export async function upsertUserFromAuth(supabaseUser: SupabaseUser) {
  const email = supabaseUser.email ?? "";
  const existing = await db.user.findUnique({ where: { id: supabaseUser.id } });
  if (existing) {
    if (existing.email !== email) {
      await db.user.update({
        where: { id: supabaseUser.id },
        data: { email, name: supabaseUser.user_metadata?.full_name as string | undefined },
      });
    }
    return existing;
  }

  const name = (supabaseUser.user_metadata?.full_name as string | undefined) ?? email.split("@")[0] ?? "User";
  const slug = `org-${supabaseUser.id.slice(0, 8)}`;

  return db.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        id: supabaseUser.id,
        email,
        name,
        avatarUrl: (supabaseUser.user_metadata?.avatar_url as string | undefined) ?? null,
      },
    });
    const org = await tx.organization.create({
      data: { name: `${name} Co.`, slug },
    });
    await tx.organizationMember.create({
      data: {
        userId: user.id,
        organizationId: org.id,
        role: OrgRole.OWNER,
      },
    });
    return user;
  });
}
