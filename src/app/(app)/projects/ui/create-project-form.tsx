"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function CreateProjectForm({ orgId }: { orgId: string }) {
  const router = useRouter();
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    const form = e.currentTarget;
    const name = (form.elements.namedItem("name") as HTMLInputElement).value.trim();
    const client = (form.elements.namedItem("client") as HTMLInputElement).value.trim() || undefined;
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ organizationId: orgId, name, clientName: client }),
      });
      const data: unknown = await res.json();
      if (!res.ok) {
        setErr(typeof (data as { error?: string }).error === "string" ? (data as { error: string }).error : "Failed");
        return;
      }
      const id = (data as { id: string }).id;
      router.push(`/projects/${id}`);
    } catch {
      setErr("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="name" className="text-xs">
          Project name
        </Label>
        <Input name="name" id="name" required minLength={1} className="h-9" placeholder="e.g. 123 Main — Suite 4" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="client" className="text-xs">
          Client (optional)
        </Label>
        <Input name="client" id="client" className="h-9" placeholder="GC or owner" />
      </div>
      {err ? <p className="text-destructive text-xs">{err}</p> : null}
      <Button type="submit" className="w-full text-xs font-medium" disabled={loading}>
        {loading ? "Creating…" : "Create project"}
      </Button>
    </form>
  );
}
