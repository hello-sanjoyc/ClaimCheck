import type { LucideIcon } from "lucide-react";

export function StatCard({ label, value, hint, icon: Icon }: { label: string; value: string; hint?: string; icon?: LucideIcon }) {
  return (
    <div className="rounded-lg border border-line bg-surface p-3">
      <dt className="flex items-center justify-between gap-2 text-xs font-semibold text-muted">
        {label}
        {Icon && <Icon aria-hidden className="size-4 text-teal" />}
      </dt>
      <dd className="mt-1 text-2xl font-bold text-navy">{value}</dd>
      {hint && <dd className="text-xs text-muted">{hint}</dd>}
    </div>
  );
}
