"use client";

import { ClipboardCheck, SearchCheck, Settings2, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/app/AuthContext";
import type { Role } from "@/api/schema";
import { Button } from "@/components/ui/Button";
import { ROLE_LABELS } from "@/lib/utils/labels";

const ROLES = [
  { role: "reviewer", icon: ClipboardCheck, text: "Review claims, upload bills and decide flags." },
  { role: "audit_lead", icon: SearchCheck, text: "Resolve appeals, see reports and the audit log." },
  { role: "admin", icon: Settings2, text: "Manage rules, tariffs, users and roles." },
] as const;

/** Only same-origin paths, so `?next=` cannot send the user elsewhere. */
function nextPath(): string {
  const next = new URLSearchParams(window.location.search).get("next");
  return next?.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/";
}

export function LoginScreen() {
  const { status, signIn } = useAuth();
  const router = useRouter();
  const [role, setRole] = useState<Role>("reviewer");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (status === "authenticated") router.replace(nextPath());
  }, [status, router]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signIn(role);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sign in failed");
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-navy p-4">
      <div className="w-full max-w-md rounded-xl bg-surface p-6 shadow-2xl">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-navy">
          <ShieldCheck aria-hidden className="size-6 text-teal" />
          ClaimCheck
        </h1>
        <p className="mt-1 text-sm text-muted">
          Demo sign-in. Choose a role; no password is needed. All data is fictional.
        </p>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <fieldset className="space-y-2">
            <legend className="mb-1 text-sm font-semibold text-navy">Sign in as</legend>
            {ROLES.map(({ role: value, icon: Icon, text }) => (
              <label
                key={value}
                className="flex cursor-pointer items-start gap-3 rounded-lg border border-line p-3 has-checked:border-teal has-checked:bg-teal-tint"
              >
                <input
                  type="radio"
                  name="role"
                  value={value}
                  checked={role === value}
                  onChange={() => setRole(value)}
                  className="mt-1 accent-teal"
                />
                <Icon aria-hidden className="mt-0.5 size-5 text-teal" />
                <span>
                  <span className="block text-sm font-semibold text-navy">{ROLE_LABELS[value]}</span>
                  <span className="block text-xs text-muted">{text}</span>
                </span>
              </label>
            ))}
          </fieldset>
          {error && (
            <p role="alert" className="text-sm font-medium text-danger">
              {error}
            </p>
          )}
          <Button type="submit" variant="primary" className="w-full" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      </div>
    </main>
  );
}
