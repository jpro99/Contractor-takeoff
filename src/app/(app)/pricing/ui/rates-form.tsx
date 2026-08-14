"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type RatesFormValues = {
  flooringMaterialPerSf: number;
  flooringLaborPerSf: number;
  flooringWastePct: number;
  paintWallMaterialPerSf: number;
  paintWallLaborPerSf: number;
  paintCeilingMaterialPerSf: number;
  paintCeilingLaborPerSf: number;
  paintWastePct: number;
  flooringHoursPer100Sf: number;
  paintHoursPer100Sf: number;
  laborHourlyBurden: number;
};

export function RatesForm({ initial }: { initial: RatesFormValues }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [values, setValues] = useState(initial);

  function set(key: keyof RatesFormValues, raw: string) {
    setValues((v) => ({ ...v, [key]: Number(raw) }));
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    start(async () => {
      const res = await fetch("/api/field/rates", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) {
        setMsg("Save failed");
        return;
      }
      setMsg("Saved");
      router.refresh();
    });
  }

  const fields: Array<{ key: keyof RatesFormValues; label: string }> = [
    { key: "flooringMaterialPerSf", label: "Flooring material $/SF" },
    { key: "flooringLaborPerSf", label: "Flooring labor $/SF" },
    { key: "flooringWastePct", label: "Flooring waste %" },
    { key: "paintWallMaterialPerSf", label: "Paint wall material $/SF" },
    { key: "paintWallLaborPerSf", label: "Paint wall labor $/SF" },
    { key: "paintCeilingMaterialPerSf", label: "Paint ceiling material $/SF" },
    { key: "paintCeilingLaborPerSf", label: "Paint ceiling labor $/SF" },
    { key: "paintWastePct", label: "Paint waste %" },
    { key: "flooringHoursPer100Sf", label: "Flooring hours / 100 SF" },
    { key: "paintHoursPer100Sf", label: "Paint hours / 100 SF" },
    { key: "laborHourlyBurden", label: "Labor burden $/hr (schedule ref)" },
  ];

  return (
    <form onSubmit={save} className="grid max-w-2xl gap-3 sm:grid-cols-2">
      {fields.map((f) => (
        <div key={f.key} className="space-y-1">
          <Label htmlFor={f.key}>{f.label}</Label>
          <Input
            id={f.key}
            inputMode="decimal"
            value={String(values[f.key])}
            onChange={(e) => set(f.key, e.target.value)}
          />
        </div>
      ))}
      <div className="sm:col-span-2 flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save rates"}
        </Button>
        {msg ? <span className="text-muted-foreground text-xs">{msg}</span> : null}
      </div>
    </form>
  );
}
