"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock, Undo2 } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useUser } from "@/app/AuthContext";
import { api } from "@/api/endpoints";
import type { AppealOutcome, AppealView, ResolveAppealBody } from "@/api/schema";
import { SeverityBadge } from "@/components/badges";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field, inputClass } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { QueryView } from "@/components/ui/QueryView";
import { EmptyState } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { invalidateClaimViews } from "@/features/claims/hooks/invalidate";
import { resolveAppealBodySchema } from "@/lib/schemas";
import { cn } from "@/lib/utils/cn";
import { formatDate, formatINR } from "@/lib/utils/format";
import { APPEAL_LABELS, FLAG_TYPE_LABELS } from "@/lib/utils/labels";
import { can } from "@/lib/utils/permissions";
import { appealKeys } from "../queryKeys";

function OutcomeBadge({ outcome }: { outcome: AppealOutcome }) {
  const [tone, icon] =
    outcome === "pending"
      ? (["amber", Clock] as const)
      : outcome === "reversed"
        ? (["danger", Undo2] as const)
        : (["ok", CheckCircle2] as const);
  return <Badge tone={tone} icon={icon} label={APPEAL_LABELS[outcome]} />;
}

function ResolveForm({ appeal }: { appeal: AppealView }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [response, setResponse] = useState("");
  const [error, setError] = useState<string>();
  const resolve = useMutation({
    mutationFn: (body: ResolveAppealBody) => api.resolveAppeal(appeal.id, body),
    onSuccess: () => toast(`${appeal.id} resolved`),
    onError: (cause) => toast(cause.message, "error"),
    onSettled: () => invalidateClaimViews(queryClient),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const result = resolveAppealBodySchema.safeParse({ outcome: submitter?.value, response });
    if (!result.success) {
      setError(result.error.issues[0]?.message);
      return;
    }
    setError(undefined);
    resolve.mutate(result.data);
  }

  return (
    <form noValidate onSubmit={submit} className="space-y-2">
      <Field label="Insurer response" error={error}>
        {(control) => (
          <textarea
            {...control}
            rows={3}
            maxLength={500}
            value={response}
            onChange={(event) => setResponse(event.target.value)}
            className={inputClass}
          />
        )}
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" value="maintained" variant="primary" disabled={resolve.isPending}>
          Maintain deduction
        </Button>
        <Button type="submit" value="reversed" disabled={resolve.isPending}>
          Reverse deduction
        </Button>
      </div>
    </form>
  );
}

function AppealDetail({ appeal }: { appeal: AppealView }) {
  const user = useUser();
  const { flag } = appeal;
  return (
    <Card title={`${appeal.id} · ${appeal.hospitalName}`} actions={<OutcomeBadge outcome={appeal.outcome} />}>
      <div className="space-y-4 text-sm">
        <section>
          <h3 className="mb-1 font-semibold text-navy">Original flag</h3>
          <p className="flex flex-wrap items-center gap-2">
            {FLAG_TYPE_LABELS[flag.type]} on {appeal.lineDescription}
            <SeverityBadge severity={flag.severity} />
            <span className="font-semibold">{formatINR(flag.excessAmount)}</span>
          </p>
          <p className="mt-1">{flag.explanation}</p>
          <Link href={`/claims/${appeal.claimId}`} className="text-teal-dark underline underline-offset-2">
            Open claim {appeal.claimId}
          </Link>
        </section>
        <section>
          <h3 className="mb-1 font-semibold text-navy">
            Evidence: {appeal.documentTitle}, page {flag.page}
          </h3>
          <p className="border-l-2 border-amber pl-2 text-xs">{flag.evidenceText}</p>
        </section>
        <section>
          <h3 className="mb-1 font-semibold text-navy">Hospital dispute, {formatDate(appeal.raisedAt)}</h3>
          <p>{appeal.dispute}</p>
          <p className="text-muted">{appeal.hospitalEvidence}</p>
        </section>
        <section>
          <h3 className="mb-1 font-semibold text-navy">Response and outcome</h3>
          {appeal.outcome !== "pending" ? (
            <>
              <p>{appeal.response}</p>
              <p className="text-muted">
                {appeal.resolvedBy}, {appeal.resolvedAt && formatDate(appeal.resolvedAt)}
              </p>
            </>
          ) : can(user.role, "appeal:resolve") ? (
            <ResolveForm appeal={appeal} />
          ) : (
            <p className="text-muted">Waiting for an audit lead to respond.</p>
          )}
        </section>
      </div>
    </Card>
  );
}

const FILTERS: [AppealOutcome | "all", string][] = [
  ["all", "All"],
  ["pending", APPEAL_LABELS.pending],
  ["maintained", "Maintained"],
  ["reversed", "Reversed"],
];

function Content({ appeals }: { appeals: AppealView[] }) {
  const [filter, setFilter] = useState<AppealOutcome | "all">("all");
  const [selectedId, setSelectedId] = useState<string>();
  const visible = appeals.filter((a) => filter === "all" || a.outcome === filter);
  const selected = visible.find((a) => a.id === selectedId) ?? visible[0];

  return (
    <>
      <div role="group" aria-label="Filter by outcome" className="mb-3 flex flex-wrap gap-2">
        {FILTERS.map(([value, label]) => (
          <Button
            key={value}
            size="sm"
            variant={filter === value ? "primary" : "secondary"}
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
          >
            {label}
          </Button>
        ))}
      </div>
      {!selected ? (
        <EmptyState title="No appeals with this outcome" />
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <Card title={`Appeals (${visible.length})`} bodyClassName="p-0">
            <ul className="divide-y divide-line">
              {visible.map((appeal) => (
                <li key={appeal.id}>
                  <button
                    type="button"
                    aria-current={appeal.id === selected.id}
                    onClick={() => setSelectedId(appeal.id)}
                    className={cn(
                      "w-full border-l-4 px-3 py-2 text-left text-sm",
                      appeal.id === selected.id ? "border-teal bg-teal-tint" : "border-transparent",
                    )}
                  >
                    <span className="flex justify-between gap-2 font-semibold text-navy">
                      <span>
                        {appeal.id} · {appeal.claimId}
                      </span>
                      <span className="tabular-nums">{formatINR(appeal.flag.excessAmount)}</span>
                    </span>
                    <span className="block text-muted">{appeal.hospitalName}</span>
                    <OutcomeBadge outcome={appeal.outcome} />
                  </button>
                </li>
              ))}
            </ul>
          </Card>
          <AppealDetail key={selected.id} appeal={selected} />
        </div>
      )}
    </>
  );
}

export function AppealsScreen() {
  const query = useQuery({ queryKey: appealKeys.all, queryFn: api.appeals });
  return (
    <>
      <PageHeader title="Appeals" description="Hospital disputes against upheld deductions." />
      <QueryView
        query={query}
        isEmpty={(data) => data.length === 0}
        empty={<EmptyState title="No appeals" message="No hospital has disputed a deduction." />}
      >
        {(data) => <Content appeals={data} />}
      </QueryView>
    </>
  );
}
