import {
  Building2,
  FileBarChart,
  FilePlus2,
  Files,
  History,
  LayoutDashboard,
  Scale,
  Settings,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/api/schema";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  roles: Role[];
}

const ALL: Role[] = ["reviewer", "audit_lead", "admin"];

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, roles: ALL },
  { href: "/claims", label: "Claims queue", icon: Files, roles: ALL },
  { href: "/claims/new", label: "Upload claim", icon: FilePlus2, roles: ["reviewer", "audit_lead"] },
  { href: "/hospitals", label: "Hospitals", icon: Building2, roles: ALL },
  { href: "/appeals", label: "Appeals", icon: Scale, roles: ALL },
  { href: "/reports", label: "Reports", icon: FileBarChart, roles: ["audit_lead", "admin"] },
  { href: "/audit", label: "Audit log", icon: History, roles: ["audit_lead", "admin"] },
  { href: "/rules", label: "Rules and tariffs", icon: SlidersHorizontal, roles: ["admin"] },
  { href: "/settings", label: "Users and settings", icon: Settings, roles: ALL },
];

/** The most specific nav entry that covers a path. */
export function navItemFor(pathname: string): NavItem | undefined {
  return NAV_ITEMS.filter(
    (item) => pathname === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`)),
  ).sort((a, b) => b.href.length - a.href.length)[0];
}
