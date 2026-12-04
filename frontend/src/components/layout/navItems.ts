import { BarChart3, BookOpenCheck, FileText, LayoutDashboard, Settings, Sparkles, type LucideIcon } from "lucide-react";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** true = only highlight on the exact path (for /app itself) */
  end?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { to: "/app", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/app/documents", label: "My Documents", icon: FileText },
  { to: "/app/workspace", label: "AI Workspace", icon: Sparkles },
  { to: "/app/quiz", label: "Quiz Center", icon: BookOpenCheck },
  { to: "/app/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/app/settings", label: "Settings", icon: Settings },
];
