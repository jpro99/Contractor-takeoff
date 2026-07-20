"use client";

import { getDocument, GlobalWorkerOptions, version as pdfjsVersion } from "pdfjs-dist";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { Loader2, Minus, Plus } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

type Props = {
  organizationId: string;
  storageKey: string;
  pageNumber: number;
  sheetLabel: string | null;
  isCalibrated: boolean;
};

if (typeof window !== "undefined") {
  GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsVersion}/build/pdf.worker.min.mjs`;
}

export function PdfPlanViewer({ organizationId, storageKey, pageNumber, sheetLabel, isCalibrated }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [scale, setScale] = useState(1);
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const sp = new URLSearchParams({ key: storageKey, organizationId });
    const r = await fetch(`/api/storage/signed-url?${sp.toString()}`);
    const j: unknown = await r.json();
    if (!r.ok) {
      setError((j as { error?: string }).error ?? "Could not load signed URL");
      setLoading(false);
      return;
    }
    const url = (j as { url: string }).url;
    try {
      const task = getDocument({ url, withCredentials: false });
      const d = await task.promise;
      setDoc(d);
    } catch (e) {
      setError(e instanceof Error ? e.message : "PDF load failed");
    } finally {
      setLoading(false);
    }
  }, [organizationId, storageKey]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const el = wrapRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas || !doc) {
      return;
    }
    let cancelled = false;
    const run = async () => {
      if (!el || !canvas) {
        return;
      }
      const page = await doc.getPage(pageNumber);
      if (cancelled) {
        return;
      }
      const base = page.getViewport({ scale: 1 });
      const w = Math.max(el.clientWidth - 8, 1);
      const auto = w / base.width;
      const s = scale * auto;
      const viewport = page.getViewport({ scale: s });
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        return;
      }
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    };
    const ro = new ResizeObserver(() => {
      void run();
    });
    ro.observe(el);
    void run();
    return () => {
      cancelled = true;
      ro.disconnect();
    };
  }, [doc, pageNumber, scale]);

  return (
    <div className="relative flex h-full min-h-0 flex-1 flex-col">
      <div className="bg-card/30 border-border/50 flex shrink-0 items-center justify-between gap-2 border-b px-2 py-1.5">
        <div className="text-muted-foreground min-w-0 text-[11px]">
          {sheetLabel ?? `Page ${pageNumber}`} · <span className="text-foreground/80">Scale &amp; tools: Stage 2</span>
        </div>
        <div className="flex items-center gap-0.5">
          <Button type="button" size="icon" variant="secondary" className="h-7 w-7" onClick={() => setScale((s) => Math.max(0.5, s * 0.9))} title="Zoom out">
            <Minus className="h-3 w-3" />
          </Button>
          <span className="text-muted-foreground w-9 text-center text-[10px] tabular-nums">{(scale * 100).toFixed(0)}%</span>
          <Button type="button" size="icon" variant="secondary" className="h-7 w-7" onClick={() => setScale((s) => s * 1.1)} title="Zoom in">
            <Plus className="h-3 w-3" />
          </Button>
        </div>
      </div>
      <div
        className="relative min-h-0 min-w-0 flex-1 overflow-auto bg-zinc-950/40"
        ref={wrapRef}
        onContextMenu={(e) => e.preventDefault()}
        role="presentation"
        aria-label="Plan page"
      >
        {loading && (
          <div className="text-muted-foreground flex h-48 w-full items-center justify-center text-xs">
            <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
          </div>
        )}
        {error && <p className="text-destructive w-full p-3 text-center text-xs">{error}</p>}
        <div className="relative p-1">
          {!isCalibrated && !loading && (
            <div className="text-amber-600/80 dark:text-amber-500/80 pointer-events-none absolute inset-0 z-10 flex items-start justify-center bg-amber-500/5 pt-2 text-center text-[10px] font-bold uppercase tracking-[0.25em]">Uncalibrated — not for export</div>
          )}
          <canvas ref={canvasRef} className="max-w-full shadow-lg" />
        </div>
      </div>
    </div>
  );
}
