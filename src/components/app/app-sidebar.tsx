"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { mainNav } from "@/lib/nav";

const logoName = "Takeoff";

export function AppSidebar() {
  const pathname = usePathname();
  return (
    <aside className="bg-sidebar/95 text-sidebar-foreground border-sidebar-border flex w-[220px] shrink-0 flex-col border-r">
      <div className="flex h-12 items-center border-b border-border/50 px-3.5">
        <Link
          href="/dashboard"
          className="text-sidebar-foreground flex items-baseline gap-1.5 text-sm font-semibold tracking-tight"
        >
          {logoName}
          <span className="text-muted-foreground/80 text-[10px] font-normal uppercase">Pro</span>
        </Link>
      </div>
      <nav className="custom-scrollbar flex flex-1 flex-col gap-0.5 overflow-y-auto p-2" aria-label="Main">
        {mainNav.map((item) => {
          const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "text-muted-foreground hover:text-sidebar-foreground flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
                active && "text-sidebar-foreground bg-sidebar-accent/50",
              )}
            >
              <Icon className="h-3.5 w-3.5 opacity-80" aria-hidden />
              <span className="truncate">{item.title}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
