import type { ReactNode } from "react";
import type { ClaimDetail } from "@/api/schema";
import { RiskBadge, StatusBadge } from "@/components/badges";
import { formatDate, formatINR } from "@/lib/utils/format";
import { CONDITION_LABELS } from "@/lib/utils/labels";

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="text-sm font-medium text-navy">{children}</dd>
    </div>
  );
}

function Amount({ label, value, emphasis }: { label: string; value: number; emphasis?: boolean }) {
  return (
    <div
      className={emphasis ? "rounded-md bg-navy px-3 py-2 text-white" : "rounded-md border border-line px-3 py-2"}
    >
      <dt className={emphasis ? "text-xs text-white/80" : "text-xs text-muted"}>{label}</dt>
      <dd className="text-lg font-bold tabular-nums">{formatINR(value)}</dd>
    </div>
  );
}

export function ClaimHeader({ detail, actions }: { detail: ClaimDetail; actions: ReactNode }) {
  const { claim } = detail;
  return (
    <header className="mb-4 rounded-lg border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-bold text-navy">{claim.id}</h1>
          <StatusBadge status={claim.status} />
          <span className="flex items-center gap-1 text-xs text-muted">
            Risk <RiskBadge score={claim.riskScore} checked={claim.pipelineStage === "ready"} />
          </span>
        </div>
        {actions}
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 md:grid-cols-4 2xl:grid-cols-7">
        <Fact label="Patient">
          {claim.patient.maskedName}, {claim.patient.age} {claim.patient.sex}
        </Fact>
        <Fact label="Policy number">{claim.policyNumber}</Fact>
        <Fact label="Hospital">{claim.hospitalName}</Fact>
        <Fact label="Diagnosis">
          {claim.diagnosis.name} ({claim.diagnosis.icd10}) · {CONDITION_LABELS[claim.condition]}
        </Fact>
        <Fact label="Stay">
          {formatDate(claim.admissionDate)} to {formatDate(claim.dischargeDate)}
        </Fact>
        <Fact label="SLA due">{formatDate(claim.slaDueDate)}</Fact>
        <Fact label="Reviewer">{claim.reviewerName ?? "Unassigned"}</Fact>
      </dl>

      <dl aria-live="polite" className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
        <Amount label="Claimed" value={claim.totals.claimed} />
        <Amount label="Flagged (not dismissed)" value={claim.totals.flagged} />
        <Amount label="On hold with hospital" value={claim.totals.onHold} />
        <Amount label="Proposed payable" value={claim.totals.proposedPayable} emphasis />
      </dl>
    </header>
  );
}
