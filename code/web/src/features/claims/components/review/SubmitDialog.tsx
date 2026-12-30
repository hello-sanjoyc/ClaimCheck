import type { ClaimDetail, FlagDecision } from "@/api/schema";
import { StatusBadge } from "@/components/badges";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { reviewOutcome } from "@/lib/utils/claimTotals";
import { formatINR } from "@/lib/utils/format";

interface Props {
  detail: ClaimDetail;
  busy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function SubmitDialog({ detail, busy, onConfirm, onClose }: Props) {
  const { claim, flags } = detail;
  const count = (decision: FlagDecision) => flags.filter((f) => f.decision === decision).length;
  const rows: [string, string][] = [
    ["Upheld flags", String(count("upheld"))],
    ["Dismissed flags", String(count("dismissed"))],
    ["Questions to hospital", String(count("query_raised"))],
    ["Claimed", formatINR(claim.totals.claimed)],
    ["Deduction", formatINR(claim.totals.upheld)],
    ["On hold", formatINR(claim.totals.onHold)],
    ["Proposed payable", formatINR(claim.totals.proposedPayable)],
  ];

  return (
    <Modal title={`Submit ${claim.id}`} onClose={onClose}>
      <dl className="divide-y divide-line text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between py-1.5">
            <dt className="text-muted">{label}</dt>
            <dd className="font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 flex items-center gap-2 text-sm">
        Result: <StatusBadge status={reviewOutcome(flags)} />
      </p>
      <div className="mt-4 flex justify-end gap-2">
        <Button onClick={onClose}>Back to review</Button>
        <Button variant="primary" disabled={busy} onClick={onConfirm}>
          {busy ? "Submitting…" : "Confirm and submit"}
        </Button>
      </div>
    </Modal>
  );
}
