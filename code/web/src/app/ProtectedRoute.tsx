"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { LoadingBlock } from "@/components/ui/Skeleton";
import { ROLE_LABELS } from "@/lib/utils/labels";
import { useAuth } from "./AuthContext";
import { navItemFor } from "./navConfig";
import { PlaceholderPage } from "./PlaceholderPage";

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { status, user } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const wasSignedIn = useRef(false);

  useEffect(() => {
    if (status === "authenticated") wasSignedIn.current = true;
    if (status !== "anonymous") return;
    // Remember the target of a deep link, but not the screen someone signed out from.
    router.replace(wasSignedIn.current ? "/login" : `/login?next=${encodeURIComponent(pathname)}`);
  }, [status, pathname, router]);

  if (!user) {
    return (
      <main className="mx-auto max-w-3xl p-8">
        <LoadingBlock label="Checking your session" />
      </main>
    );
  }

  const allowed = navItemFor(pathname)?.roles.includes(user.role) ?? true;
  return (
    <AppShell>
      {allowed ? (
        children
      ) : (
        <PlaceholderPage
          title="Not available for your role"
          message={`The ${ROLE_LABELS[user.role]} role cannot open this screen. Sign out and choose another role.`}
        />
      )}
    </AppShell>
  );
}
