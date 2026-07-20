import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { upsertUserFromAuth } from "@/lib/auth/upsert-user";

export async function GET(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return NextResponse.json({ error: "Supabase is not configured" }, { status: 500 });
  }
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  if (!code) {
    return NextResponse.redirect(new URL("/login?error=missing_code", origin));
  }
  const response = NextResponse.redirect(new URL("/dashboard", origin));
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookies) {
        for (const c of cookies) {
          response.cookies.set(c.name, c.value, c.options);
        }
      },
    },
  });
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    return NextResponse.redirect(new URL("/login?error=exchange", origin));
  }
  await upsertUserFromAuth(data.user);
  return response;
}
