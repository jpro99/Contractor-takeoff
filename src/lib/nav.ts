import {
  BarChart3,
  BookOpen,
  Building2,
  ClipboardCheck,
  FileText,
  FolderOpen,
  LayoutDashboard,
  Ruler,
  Search,
  Settings2,
  Truck,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type NavItem = { title: string; href: string; icon: LucideIcon; badge?: string };

export const mainNav: NavItem[] = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { title: "Projects", href: "/projects", icon: FolderOpen },
  { title: "Room & quantities", href: "/rooms", icon: Building2 },
  { title: "Takeoff", href: "/takeoff", icon: Ruler },
  { title: "Calibration", href: "/calibration", icon: Ruler },
  { title: "Estimates", href: "/estimates", icon: BarChart3 },
  { title: "Proposals", href: "/proposals", icon: FileText },
  { title: "Work orders", href: "/work-orders", icon: Truck },
  { title: "Field packets", href: "/field-packets", icon: ClipboardCheck },
  { title: "Review / QA", href: "/review", icon: Search },
  { title: "Pricing book", href: "/pricing", icon: BookOpen },
  { title: "Settings", href: "/settings", icon: Settings2 },
];
