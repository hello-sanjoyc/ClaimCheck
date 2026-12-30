import { Check, Loader2 } from "lucide-react";
import type { PipelineStage } from "@/api/schema";
import { cn } from "@/lib/utils/cn";

const STAGES: { stage: PipelineStage; label: string }[] = [
  { stage: "reading", label: "Reading" },
  { stage: "standardising", label: "Standardising" },
  { stage: "checking", label: "Checking" },
  { stage: "ready", label: "Ready" },
];

export function PipelineProgress({ stage, running }: { stage: PipelineStage; running: boolean }) {
  const current = STAGES.findIndex((s) => s.stage === stage);
  const percent = Math.round(((current + (stage === "ready" ? 1 : 0.5)) / STAGES.length) * 100);
  return (
    <div className="space-y-3">
      <div
        role="progressbar"
        aria-label="Claim processing"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={STAGES[current]?.label}
        className="h-2 overflow-hidden rounded-full bg-navy/10"
      >
        <div className="h-full bg-teal transition-all duration-500" style={{ width: `${percent}%` }} />
      </div>
      <ol className="grid grid-cols-4 gap-2 text-sm">
        {STAGES.map((s, index) => {
          const done = index < current || stage === "ready";
          const active = index === current && !done;
          return (
            <li
              key={s.stage}
              aria-current={active ? "step" : undefined}
              className={cn("flex items-center gap-1.5", done || active ? "font-semibold text-navy" : "text-muted")}
            >
              {done ? (
                <Check aria-label="Done" className="size-4 text-teal" />
              ) : active && running ? (
                <Loader2 aria-label="In progress" className="size-4 animate-spin text-teal" />
              ) : (
                <span aria-hidden className="size-4 text-center">
                  {index + 1}
                </span>
              )}
              {s.label}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
