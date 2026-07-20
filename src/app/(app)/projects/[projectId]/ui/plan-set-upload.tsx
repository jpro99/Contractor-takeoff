"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Props = { projectId: string; organizationId: string };

export function PlanSetUpload({ projectId, organizationId }: Props) {
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null);
    setOk(null);
    setLoading(true);
    const form = e.currentTarget;
    const file = (form.elements.namedItem("file") as HTMLInputElement).files?.[0];
    if (!file) {
      setErr("Choose a PDF file.");
      setLoading(false);
      return;
    }
    const setName = (form.elements.namedItem("setName") as HTMLInputElement).value || "Base plans";
    const body = new FormData();
    body.set("file", file);
    body.set("projectId", projectId);
    body.set("organizationId", organizationId);
    body.set("setName", setName);
    try {
      const res = await fetch("/api/plan-sets/upload", { method: "POST", body });
      const data: unknown = await res.json();
      if (!res.ok) {
        setErr(typeof (data as { error?: string }).error === "string" ? (data as { error: string }).error : "Upload failed");
        return;
      }
      setOk("Uploaded. Preparing pages…");
      const id = (data as { planSetId: string }).planSetId;
      window.location.href = `/projects/${projectId}/plan-sets/${id}`;
    } catch {
      setErr("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="bg-muted/10 border-border/50 max-w-md space-y-2 rounded-md border p-3">
      <p className="text-muted-foreground text-[10px] font-medium uppercase tracking-wide">Upload plan PDF</p>
      <div className="space-y-1.5">
        <Label className="text-xs">Set name</Label>
        <Input name="setName" defaultValue="Base plans" className="h-8 text-xs" />
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs">File</Label>
        <Input name="file" type="file" accept="application/pdf" className="h-9 text-xs" required />
      </div>
      {err ? <p className="text-destructive text-xs">{err}</p> : null}
      {ok ? <p className="text-primary text-xs">{ok}</p> : null}
      <Button type="submit" size="sm" className="text-xs" disabled={loading}>
        {loading ? "Uploading…" : "Upload to storage & create sheets"}
      </Button>
    </form>
  );
}
