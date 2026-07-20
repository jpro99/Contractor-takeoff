"use client";

import { Moon, Sun, User2 } from "lucide-react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { createClientSupabase } from "@/lib/supabase/client";

type Props = {
  orgName: string;
  userEmail: string;
};

export function AppHeader({ orgName, userEmail }: Props) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();

  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-border/80 bg-card/30 px-4">
      <div className="flex min-w-0 items-center gap-2">
        <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px] shadow-emerald-500/50" title="App status" />
        <p className="text-muted-foreground max-w-md truncate text-xs font-medium tracking-wide">
          {orgName}
        </p>
      </div>
      <div className="flex items-center gap-1.5">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="relative h-8 w-8"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          title="Theme"
        >
          <Sun className="h-3.5 w-3.5 scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
          <Moon className="absolute h-3.5 w-3.5 scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            className="hover:bg-muted inline-flex h-8 w-8 items-center justify-center rounded-md text-foreground/90 outline-none focus-visible:ring-2"
            title="Account"
          >
            <User2 className="h-3.5 w-3.5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 text-xs">
            <div className="px-2 py-1.5 text-muted-foreground break-all text-[10px]">{userEmail}</div>
            <DropdownMenuItem
              className="text-xs"
              onClick={async () => {
                const s = createClientSupabase();
                await s.auth.signOut();
                window.location.href = "/login";
              }}
            >
              Sign out
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-xs"
              onClick={() => {
                router.push("/settings");
              }}
            >
              Settings
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
