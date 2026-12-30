import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type Tone = "neutral" | "teal" | "amber" | "danger" | "ok" | "navy";

const TONES: Record<Tone, string> = {
  neutral: "bg-offwhite text-ink border-line",
  teal: "bg-teal-tint text-teal-dark border-teal/30",
  amber: "bg-amber-tint text-amber-ink border-amber/60",
  danger: "bg-danger-tint text-danger border-danger/30",
  ok: "bg-ok-tint text-ok border-ok/30",
  navy: "bg-navy text-white border-navy",
};

export function Badge({ tone = "neutral", icon: Icon, label }: { tone?: Tone; icon?: LucideIcon; label: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        TONES[tone],
      )}
    >
      {Icon && <Icon aria-hidden className="size-3" />}
      {label}
    </span>
  );
}
