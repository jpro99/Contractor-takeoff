import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function HomePage() {
  return (
    <div className="min-h-svh">
      <div className="from-background to-muted/20 relative min-h-svh border-b">
        <div
          className="absolute inset-0"
          style={{
            background: "radial-gradient(ellipse 80% 50% at 50% -20%, color-mix(in oklch, var(--color-emerald-500) 12%, transparent), transparent)",
          }}
        />
        <div className="relative z-1 mx-auto flex min-h-svh max-w-5xl flex-col justify-center px-6 py-20">
          <p className="text-primary mb-3 text-[11px] font-semibold uppercase tracking-widest">Plan-first estimating</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl md:max-w-2xl">
            An all-in-one takeoff platform built for real bids, real flooring, and real field crews.
          </h1>
          <p className="text-muted-foreground mt-4 max-w-xl text-sm leading-relaxed">
            Upload county and architect PDFs, calibrate every sheet, run manual then AI-assisted takeoff, and output
            proposals, work orders, and installer packets — with traceable numbers end to end.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/login"
              className={cn(buttonVariants({ size: "default" }), "gap-2 text-xs font-semibold")}
            >
              Open app <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/dashboard"
              className={cn(buttonVariants({ size: "default", variant: "secondary" }), "text-xs font-medium")}
            >
              Dashboard (signed in)
            </Link>
          </div>
        </div>
      </div>
      <section className="mx-auto max-w-5xl space-y-6 px-6 py-12">
        <h2 className="text-foreground/90 text-lg font-medium tracking-tight">What runs here today (Stage 1)</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { t: "Projects & plan sets", d: "Multi-project workspace, PDF storage, and per-sheet plan objects." },
            { t: "PDF viewer", d: "In-browser plan rendering with panned zoom, built on PDF.js." },
            { t: "Data model", d: "Prisma schema for calibration, takeoff geometry, pricing, and audit trails." },
            { t: "Next stages", d: "Calibration wizards, manual tools, pricing engine, AI suggestions, and exports." },
            { t: "Trust & accuracy", d: "Uncalibrated sheets stay flagged; every quantity traces to geometry and rules." },
            { t: "Field outputs", d: "Room packets, work orders, and marked-up plans (coming in Stage 3)." },
          ].map((x) => (
            <Card key={x.t} className="bg-card/40 border-border/60">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold tracking-tight">{x.t}</CardTitle>
                <CardDescription className="text-xs leading-normal">{x.d}</CardDescription>
              </CardHeader>
              <CardContent />
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
