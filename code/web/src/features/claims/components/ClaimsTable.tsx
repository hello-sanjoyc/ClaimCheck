import { ArrowDown, ArrowUp, ArrowUpDown, Clock } from "lucide-react";
import Link from "next/link";
import type { ClaimListParams, ClaimSort, ClaimSummary } from "@/api/schema";
import { RiskBadge, StatusBadge } from "@/components/badges";
import { Badge } from "@/components/ui/Badge";
import { numericClass, tableClass, tdClass, thClass } from "@/components/ui/table";
import { cn } from "@/lib/utils/cn";
import { formatDate, formatINR, toISODate } from "@/lib/utils/format";
import { CONDITION_LABELS } from "@/lib/utils/labels";

const COLUMNS: { label: string; sort?: ClaimSort; numeric?: boolean }[] = [
  { label: "Claim", sort: "id" },
  { label: "Patient" },
  { label: "Hospital", sort: "hospitalName" },
  { label: "Status", sort: "status" },
  { label: "Risk", sort: "riskScore" },
  { label: "Claimed", sort: "claimedAmount", numeric: true },
  { label: "Flags", numeric: true },
  { label: "Received", sort: "receivedAt" },
  { label: "SLA due", sort: "slaDueDate" },
];

interface Props {
  claims: ClaimSummary[];
  params: ClaimListParams;
  update: (patch: Partial<ClaimListParams>) => void;
}

export function isOverdue(claim: ClaimSummary) {
  return !claim.reviewedAt && claim.slaDueDate < toISODate(new Date());
}

export function ClaimsTable({ claims, params, update }: Props) {
  return (
    <div className="overflow-x-auto">
      <table className={tableClass}>
        <caption className="sr-only">Claims matching the current filters</caption>
        <thead>
          <tr>
            {COLUMNS.map(({ label, sort, numeric }) => {
              const active = sort !== undefined && params.sort === sort;
              const Icon = !active ? ArrowUpDown : params.order === "asc" ? ArrowUp : ArrowDown;
              return (
                <th
                  key={label}
                  scope="col"
                  aria-sort={active ? (params.order === "asc" ? "ascending" : "descending") : undefined}
                  className={cn(thClass, numeric && "text-right")}
                >
                  {sort ? (
                    <button
                      type="button"
                      onClick={() => update({ sort, order: active && params.order === "asc" ? "desc" : "asc" })}
                      className="inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      {label}
                      <Icon aria-hidden className={cn("size-3", !active && "opacity-50")} />
                    </button>
                  ) : (
                    label
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {claims.map((claim) => (
            <tr key={claim.id} className="hover:bg-offwhite">
              <th scope="row" className={cn(tdClass, "text-left font-semibold whitespace-nowrap")}>
                <Link href={`/claims/${claim.id}`} className="text-teal-dark underline underline-offset-2">
                  {claim.id}
                </Link>
              </th>
              <td className={tdClass}>
                {claim.patient.maskedName}
                <span className="block text-xs text-muted">{CONDITION_LABELS[claim.condition]}</span>
              </td>
              <td className={tdClass}>{claim.hospitalName}</td>
              <td className={tdClass}>
                <StatusBadge status={claim.status} />
              </td>
              <td className={tdClass}>
                <RiskBadge score={claim.riskScore} checked={claim.pipelineStage === "ready"} />
              </td>
              <td className={cn(tdClass, numericClass)}>{formatINR(claim.claimedAmount)}</td>
              <td className={cn(tdClass, numericClass)}>{claim.flagCount}</td>
              <td className={cn(tdClass, "whitespace-nowrap")}>{formatDate(claim.receivedAt)}</td>
              <td className={cn(tdClass, "whitespace-nowrap")}>
                {formatDate(claim.slaDueDate)}
                {isOverdue(claim) && (
                  <span className="mt-0.5 block">
                    <Badge tone="danger" icon={Clock} label="Overdue" />
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
