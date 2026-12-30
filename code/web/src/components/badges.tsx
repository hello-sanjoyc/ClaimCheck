import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  CircleDot,
  FileQuestion,
  Info,
  Loader,
  MinusCircle,
  Scale,
  Upload,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import type { ClaimStatus, FlagDecision, Severity } from "@/api/schema";
import { riskBand } from "@/lib/utils/claimTotals";
import { DECISION_LABELS, SEVERITY_LABELS, STATUS_LABELS } from "@/lib/utils/labels";
import { Badge, type Tone } from "./ui/Badge";

const STATUS: Record<ClaimStatus, [Tone, LucideIcon]> = {
  uploaded: ["neutral", Upload],
  processing: ["neutral", Loader],
  needs_review: ["amber", CircleDot],
  approved: ["ok", CheckCircle2],
  approved_with_deduction: ["teal", MinusCircle],
  query_raised: ["amber", FileQuestion],
  appealed: ["danger", Scale],
  closed: ["neutral", CheckCircle2],
};

const SEVERITY: Record<Severity, [Tone, LucideIcon]> = {
  low: ["neutral", Info],
  medium: ["amber", AlertTriangle],
  high: ["danger", AlertTriangle],
  critical: ["danger", AlertOctagon],
};

const DECISION: Record<FlagDecision, [Tone, LucideIcon]> = {
  pending: ["neutral", CircleDashed],
  upheld: ["teal", CheckCircle2],
  dismissed: ["neutral", XCircle],
  query_raised: ["amber", FileQuestion],
};

export function StatusBadge({ status }: { status: ClaimStatus }) {
  const [tone, icon] = STATUS[status];
  return <Badge tone={tone} icon={icon} label={STATUS_LABELS[status]} />;
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  const [tone, icon] = SEVERITY[severity];
  return <Badge tone={tone} icon={icon} label={`${SEVERITY_LABELS[severity]} severity`} />;
}

export function DecisionBadge({ decision }: { decision: FlagDecision }) {
  const [tone, icon] = DECISION[decision];
  return <Badge tone={tone} icon={icon} label={DECISION_LABELS[decision]} />;
}

export function RiskBadge({ score, checked = true }: { score: number; checked?: boolean }) {
  if (!checked) return <Badge icon={CircleDashed} label="Not checked" />;
  const band = riskBand(score);
  const [tone, icon, label]: [Tone, LucideIcon, string] =
    band === "high"
      ? ["danger", AlertOctagon, "High"]
      : band === "medium"
        ? ["amber", AlertTriangle, "Medium"]
        : ["ok", CheckCircle2, "Low"];
  return <Badge tone={tone} icon={icon} label={`${score} ${label}`} />;
}
