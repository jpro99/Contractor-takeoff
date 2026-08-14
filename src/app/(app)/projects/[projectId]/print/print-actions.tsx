"use client";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function PrintActions() {
  return (
    <div className="no-print sticky top-0 z-10 flex justify-end gap-2 border-b border-neutral-200 bg-white/95 p-3 backdrop-blur print:hidden">
      <button type="button" className={cn(buttonVariants())} onClick={() => window.print()}>
        Print / Save PDF
      </button>
    </div>
  );
}
