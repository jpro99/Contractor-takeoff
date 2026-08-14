"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Props = { projectId: string };

/** Manual room entry when not scanning from iPad (same API as field app). */
export function ManualRoomForm({ projectId }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [area, setArea] = useState("200");
  const [perimeter, setPerimeter] = useState("60");
  const [height, setHeight] = useState("8");
  const [doors, setDoors] = useState("1");
  const [mult, setMult] = useState("1");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const peri = Number(perimeter);
      const walls = [
        { lengthFt: peri / 4, label: "Wall A" },
        { lengthFt: peri / 4, label: "Wall B" },
        { lengthFt: peri / 4, label: "Wall C" },
        { lengthFt: peri / 4, label: "Wall D" },
      ];
      const doorN = Math.max(0, Math.floor(Number(doors) || 0));
      const res = await fetch("/api/field/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          name: name.trim() || "Room",
          grossAreaSqft: Number(area) || 0,
          ceilingHeightFt: Number(height) || 8,
          quantityMultiplier: Math.max(1, Math.floor(Number(mult) || 1)),
          walls,
          openings: doorN > 0 ? [{ type: "door", count: doorN, width: 3, height: 7 }] : [],
          confirmed: true,
        }),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => null)) as { error?: unknown } | null;
        setError(typeof j?.error === "string" ? j.error : "Save failed");
        return;
      }
      setName("");
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="border-border/50 grid max-w-xl gap-3 rounded-md border p-3 sm:grid-cols-2">
      <div className="space-y-1 sm:col-span-2">
        <Label htmlFor="room-name">Room name</Label>
        <Input id="room-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Lobby / Guest 214" />
      </div>
      <div className="space-y-1">
        <Label htmlFor="area">Floor SF</Label>
        <Input id="area" value={area} onChange={(e) => setArea(e.target.value)} inputMode="decimal" />
      </div>
      <div className="space-y-1">
        <Label htmlFor="peri">Wall perimeter LF</Label>
        <Input id="peri" value={perimeter} onChange={(e) => setPerimeter(e.target.value)} inputMode="decimal" />
      </div>
      <div className="space-y-1">
        <Label htmlFor="ht">Ceiling height ft</Label>
        <Input id="ht" value={height} onChange={(e) => setHeight(e.target.value)} inputMode="decimal" />
      </div>
      <div className="space-y-1">
        <Label htmlFor="doors">Doors</Label>
        <Input id="doors" value={doors} onChange={(e) => setDoors(e.target.value)} inputMode="numeric" />
      </div>
      <div className="space-y-1">
        <Label htmlFor="mult">Multiply × (hotel type)</Label>
        <Input id="mult" value={mult} onChange={(e) => setMult(e.target.value)} inputMode="numeric" />
      </div>
      {error ? <p className="text-destructive text-xs sm:col-span-2">{error}</p> : null}
      <div className="sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Add room"}
        </Button>
      </div>
    </form>
  );
}
