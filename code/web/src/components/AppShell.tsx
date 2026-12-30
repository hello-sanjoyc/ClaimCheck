"use client";

import { useQueryClient } from "@tanstack/react-query";
import { LogOut, Menu, ShieldCheck, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useAuth, useUser } from "@/app/AuthContext";
import { NAV_ITEMS, navItemFor } from "@/app/navConfig";
import { isForcingErrors, setForcingErrors } from "@/lib/mock/settings";
import { cn } from "@/lib/utils/cn";
import { ROLE_LABELS } from "@/lib/utils/labels";
import { Badge } from "./ui/Badge";
import { Button } from "./ui/Button";

const isDev = process.env.NODE_ENV !== "production";

function ErrorToggle() {
  const queryClient = useQueryClient();
  const [forced, setForced] = useState(isForcingErrors);
  return (
    <label className="flex items-center gap-1.5 rounded-md border border-dashed border-amber px-2 py-1 text-xs text-amber-ink">
      <input
        type="checkbox"
        checked={forced}
        onChange={(event) => {
          setForced(event.target.checked);
          setForcingErrors(event.target.checked);
          void queryClient.resetQueries();
        }}
      />
      Force errors (dev)
    </label>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const user = useUser();
  const { signOut } = useAuth();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const active = navItemFor(pathname)?.href;

  return (
    <div className="min-h-screen lg:flex">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2"
      >
        Skip to content
      </a>

      <aside
        className={cn(
          "bg-navy text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-56 lg:shrink-0 lg:flex-col",
          menuOpen ? "block" : "hidden",
        )}
      >
        <p className="flex items-center gap-2 px-4 py-3.5 text-lg font-bold">
          <ShieldCheck aria-hidden className="size-5 text-amber" />
          ClaimCheck
        </p>
        <nav aria-label="Main" className="px-2 pb-3">
          <ul className="space-y-0.5">
            {NAV_ITEMS.filter((item) => item.roles.includes(user.role)).map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={active === href ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm focus-visible:outline-amber",
                    active === href ? "bg-teal font-semibold" : "text-white/85 hover:bg-navy-soft",
                  )}
                >
                  <Icon aria-hidden className="size-4" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="mt-auto hidden px-4 py-3 text-xs text-white/70 lg:block">Demo with fictional data</p>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center gap-3 border-b border-line bg-surface px-4 py-2">
          <Button
            variant="ghost"
            size="sm"
            className="lg:hidden"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X aria-hidden className="size-4" /> : <Menu aria-hidden className="size-4" />}
            Menu
          </Button>
          <div className="ml-auto flex flex-wrap items-center gap-3">
            {isDev && <ErrorToggle />}
            <span className="text-sm font-medium text-navy">{user.name}</span>
            <Badge tone="navy" label={ROLE_LABELS[user.role]} />
            <Button variant="ghost" size="sm" onClick={signOut}>
              <LogOut aria-hidden className="size-4" />
              Sign out
            </Button>
          </div>
        </header>
        <main id="content" tabIndex={-1} className="p-4 lg:p-5">
          {children}
        </main>
      </div>
    </div>
  );
}
