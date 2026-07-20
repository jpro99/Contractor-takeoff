"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import Link from "next/link";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClientSupabase } from "@/lib/supabase/client";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

function LoginForm() {
  const q = useSearchParams();
  const next = q.get("next") ?? "/dashboard";
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    const form = e.currentTarget;
    const data = {
      email: (form.elements.namedItem("email") as HTMLInputElement).value,
      password: (form.elements.namedItem("password") as HTMLInputElement).value,
    };
    const parsed = schema.safeParse(data);
    if (!parsed.success) {
      setErr("Check email and password (min 6 characters).");
      setLoading(false);
      return;
    }
    try {
      const supabase = createClientSupabase();
      const { error } = await supabase.auth.signInWithPassword(parsed.data);
      if (error) {
        setErr(error.message);
        return;
      }
      window.location.href = next;
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="email" className="text-xs">
          Email
        </Label>
        <Input name="email" type="email" id="email" required autoComplete="email" className="h-9" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password" className="text-xs">
          Password
        </Label>
        <Input name="password" type="password" id="password" required className="h-9" />
      </div>
      {err ? <p className="text-destructive text-xs">{err}</p> : null}
      <Button type="submit" className="w-full text-xs font-medium" disabled={loading}>
        {loading ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-6">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Sign in</h1>
          <p className="text-muted-foreground text-xs">Takeoff Pro</p>
        </div>
        <Suspense fallback={<p className="text-muted-foreground text-xs">Loading…</p>}>
          <LoginForm />
        </Suspense>
        <p className="text-center text-xs">
          <Link href="/" className="text-muted-foreground hover:underline">
            Home
          </Link>
        </p>
      </div>
    </div>
  );
}
