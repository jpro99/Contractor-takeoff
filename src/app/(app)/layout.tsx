import { redirect } from "next/navigation";
import type { ReactNode } from "react";

export const dynamic = "force-dynamic";
import { AppHeader } from "@/components/app/app-header";
import { AppSidebar } from "@/components/app/app-sidebar";
import { upsertUserFromAuth } from "@/lib/auth/upsert-user";
import { getAppContext } from "@/lib/app/get-app-context";
import { getUser } from "@/lib/supabase/server";

export default async function AppGroupLayout({ children }: { children: ReactNode }) {
  if (process.env.SUPABASE_AUTH_BYPASS === "1" && process.env.DEV_BYPASS_USER_ID) {
    const ctx = await getAppContext();
    if (!ctx) {
      return (
        <div className="min-h-svh p-6 text-sm">
          <p className="text-destructive max-w-md">
            Development bypass: set `DEV_BYPASS_USER_ID` in `.env` to a user id from `npx prisma db seed` (see
            `.env.example`).
          </p>
        </div>
      );
    }
    return <AppFrame ctx={ctx}>{children}</AppFrame>;
  }
  const { user, session } = await getUser();
  if (!session || !user) {
    redirect("/login");
  }
  await upsertUserFromAuth(user);
  const ctx = await getAppContext();
  if (!ctx) {
    return (
      <div className="min-h-svh p-6 text-sm">
        <p>Your account is being set up. Refresh the page, or sign out and sign in again.</p>
      </div>
    );
  }
  return <AppFrame ctx={ctx}>{children}</AppFrame>;
}

function AppFrame({
  ctx,
  children,
}: {
  ctx: { orgName: string; email: string };
  children: ReactNode;
}) {
  return (
    <div className="bg-background flex min-h-svh">
      <div className="print:hidden">
        <AppSidebar />
      </div>
      <div className="flex min-h-svh min-w-0 flex-1 flex-col">
        <div className="print:hidden">
          <AppHeader orgName={ctx.orgName} userEmail={ctx.email} />
        </div>
        <main className="custom-scrollbar flex-1 overflow-auto p-3 pt-0 print:overflow-visible print:p-0">
          {children}
        </main>
      </div>
    </div>
  );
}
