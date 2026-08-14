import { notFound } from "next/navigation";
import { getAppContext } from "@/lib/app/get-app-context";
import { db } from "@/lib/db";
import { buildRoughBid, roomsFromDb } from "@/lib/estimate/rough-bid";
import { getOrCreateDefaultRates } from "@/lib/estimate/rates";
import { PrintActions } from "./print-actions";

type Props = { params: Promise<{ projectId: string }> };

export default async function PrintPacketPage({ params }: Props) {
  const { projectId } = await params;
  const ctx = await getAppContext();
  if (!ctx) return null;

  const project = await db.project.findFirst({
    where: { id: projectId, organizationId: ctx.orgId },
    include: {
      rooms: {
        include: { openings: true },
        orderBy: [{ sortIndex: "asc" }, { createdAt: "asc" }],
      },
      address: true,
    },
  });
  if (!project) notFound();

  const rates = await getOrCreateDefaultRates(ctx.orgId);
  const bid = buildRoughBid(roomsFromDb(project.rooms), rates);
  const printed = new Date().toLocaleString();

  return (
    <div className="bg-white text-black">
      <PrintActions />
      <article className="mx-auto max-w-3xl space-y-8 p-8 print:max-w-none print:p-0">
        <header className="border-b border-neutral-300 pb-4">
          <p className="text-xs tracking-wide text-neutral-500 uppercase">Contractor Field · Bid packet</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">{project.name}</h1>
          <p className="text-sm text-neutral-600">
            {project.clientName ?? "—"}
            {project.jobNumber ? ` · Job ${project.jobNumber}` : ""}
          </p>
          {project.address ? (
            <p className="text-sm text-neutral-600">
              {project.address.line1}
              {project.address.city ? `, ${project.address.city}` : ""}
              {project.address.state ? ` ${project.address.state}` : ""}
            </p>
          ) : null}
          <p className="mt-2 text-xs text-neutral-500">Printed {printed}</p>
        </header>

        <section className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <Stat label="Floor SF" value={bid.totals.flooringSf.toLocaleString()} />
          <Stat label="Wall paint SF" value={bid.totals.wallPaintSf.toLocaleString()} />
          <Stat label="Ceiling paint SF" value={bid.totals.ceilingPaintSf.toLocaleString()} />
          <Stat label="Rough bid $" value={bid.totals.grand.toLocaleString()} />
        </section>

        {project.rooms.map((room) => {
          const walls = Array.isArray(room.wallsJson)
            ? (room.wallsJson as Array<{ lengthFt: number; label?: string }>)
            : [];
          const mult = Math.max(1, room.quantityMultiplier);
          return (
            <section key={room.id} className="break-inside-avoid border border-neutral-300 p-4">
              <h2 className="text-lg font-semibold">
                {room.name ?? "Room"}
                {mult > 1 ? ` × ${mult}` : ""}
              </h2>
              <p className="text-sm text-neutral-600">
                Floor {(room.grossAreaSqft ?? 0).toFixed(1)} SF
                {mult > 1 ? ` each · ${(Number(room.grossAreaSqft ?? 0) * mult).toFixed(1)} SF total` : ""} · Ceiling{" "}
                {(room.ceilingHeightFt ?? 8).toFixed(1)}′ · Perimeter {(room.wallLinearFt ?? 0).toFixed(1)} LF
              </p>
              <RoomPlanSvg
                walls={walls}
                areaSf={room.grossAreaSqft ?? 0}
                doors={room.openings.filter((o) => o.type === "door")}
              />
              <ul className="mt-3 grid gap-1 text-sm sm:grid-cols-2">
                {walls.map((w, i) => (
                  <li key={i}>
                    {w.label ?? `Wall ${i + 1}`}: <strong>{w.lengthFt.toFixed(2)} ft</strong>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-sm">
                Doors: {room.openings.filter((o) => o.type === "door").reduce((s, o) => s + o.count, 0)} · Windows:{" "}
                {room.openings.filter((o) => o.type === "window").reduce((s, o) => s + o.count, 0)} · Wall paint{" "}
                {(room.wallPaintSf ?? 0).toFixed(0)} SF · Ceiling paint {(room.ceilingPaintSf ?? 0).toFixed(0)} SF
              </p>
            </section>
          );
        })}

        <section className="break-inside-avoid border border-neutral-300 p-4">
          <h2 className="text-lg font-semibold">Rough estimate — paint & flooring</h2>
          <table className="mt-3 w-full text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-300">
                <th className="py-1 font-medium">Line</th>
                <th className="py-1 font-medium">Qty</th>
                <th className="py-1 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {bid.lines
                .filter((l) => l.kind !== "labor_hours")
                .map((l, i) => (
                  <tr key={i} className="border-b border-neutral-200">
                    <td className="py-1.5">{l.label}</td>
                    <td className="py-1.5">
                      {l.quantity} {l.unit}
                    </td>
                    <td className="py-1.5 text-right tabular-nums">${l.total.toLocaleString()}</td>
                  </tr>
                ))}
              <tr>
                <td className="py-2 font-semibold">Grand total</td>
                <td />
                <td className="py-2 text-right font-semibold tabular-nums">${bid.totals.grand.toLocaleString()}</td>
              </tr>
            </tbody>
          </table>
          <p className="mt-3 text-xs text-neutral-500">
            Includes waste factors from field rates. Estimated crew hours: {bid.totals.hours}. Not a formal contract —
            revise rates before sending a final bid.
          </p>
        </section>
      </article>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-neutral-300 p-3">
      <p className="text-xs text-neutral-500">{label}</p>
      <p className="text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function RoomPlanSvg({
  walls,
  areaSf,
  doors,
}: {
  walls: Array<{ lengthFt: number; label?: string }>;
  areaSf: number;
  doors: Array<{ width: number | null; count: number }>;
}) {
  // Simple rectangle scaled from area + perimeter approximation for print
  const peri = walls.reduce((s, w) => s + w.lengthFt, 0) || Math.sqrt(Math.max(areaSf, 1)) * 4;
  const w = Math.max(8, Math.min(40, peri / 4));
  const h = Math.max(6, areaSf / w || w * 0.75);
  const scale = 220 / Math.max(w, h);
  const pw = w * scale;
  const ph = h * scale;
  const doorCount = doors.reduce((s, d) => s + d.count, 0);

  return (
    <svg viewBox={`0 0 ${pw + 40} ${ph + 40}`} className="mt-3 w-full max-w-md" role="img" aria-label="Room outline">
      <rect x={20} y={20} width={pw} height={ph} fill="#f8fafc" stroke="#111" strokeWidth={2} />
      {walls.slice(0, 4).map((wall, i) => {
        const label = `${wall.lengthFt.toFixed(1)}'`;
        const positions = [
          { x: 20 + pw / 2, y: 14 },
          { x: 20 + pw + 8, y: 20 + ph / 2 },
          { x: 20 + pw / 2, y: 20 + ph + 14 },
          { x: 12, y: 20 + ph / 2 },
        ];
        const p = positions[i] ?? positions[0];
        return (
          <text key={i} x={p.x} y={p.y} textAnchor="middle" fontSize={10} fill="#333">
            {label}
          </text>
        );
      })}
      {doorCount > 0 ? (
        <text x={20 + pw / 2} y={20 + ph / 2} textAnchor="middle" fontSize={11} fill="#555">
          {doorCount} door{doorCount === 1 ? "" : "s"} · {areaSf.toFixed(0)} SF
        </text>
      ) : (
        <text x={20 + pw / 2} y={20 + ph / 2} textAnchor="middle" fontSize={11} fill="#555">
          {areaSf.toFixed(0)} SF
        </text>
      )}
    </svg>
  );
}
