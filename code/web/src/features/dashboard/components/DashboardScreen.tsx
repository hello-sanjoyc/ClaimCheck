"use client";

import { useQuery } from "@tanstack/react-query";
import { AlarmClock, BadgeIndianRupee, CheckCheck, Inbox, SearchCheck, Timer } from "lucide-react";
import Link from "next/link";
import { useUser } from "@/app/AuthContext";
import { api } from "@/api/endpoints";
import type { ClaimSummary, Dashboard } from "@/api/schema";
import { RiskBadge, StatusBadge } from "@/components/badges";
import { BarChart, DoughnutChart, LineChart } from "@/components/charts";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { QueryView } from "@/components/ui/QueryView";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatCard } from "@/components/ui/StatCard";
import { EmptyState } from "@/components/ui/States";
import { formatCompactINR, formatDate, formatINR } from "@/lib/utils/format";
import { FLAG_TYPE_LABELS, STATUS_LABELS } from "@/lib/utils/labels";
import { dashboardKeys } from "../queryKeys";

function MyQueue({ claims }: { claims: ClaimSummary[] }) {
  if (claims.length === 0) {
    return <EmptyState title="Your queue is empty" message="No claims are assigned to you right now." />;
  }
  return (
    <ul className="divide-y divide-line">
      {claims.map((claim) => (
        <li key={claim.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 text-sm">
          <Link href={`/claims/${claim.id}`} className="font-semibold text-teal-dark underline underline-offset-2">
            {claim.id}
          </Link>
          <span className="min-w-0 flex-1 truncate">{claim.hospitalName}</span>
          <StatusBadge status={claim.status} />
          <RiskBadge score={claim.riskScore} checked={claim.pipelineStage === "ready"} />
          <span className="tabular-nums">{formatINR(claim.claimedAmount)}</span>
          <span className="text-xs text-muted">Due {formatDate(claim.slaDueDate)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Uploaded and processing claims share a slice, so no chart colour repeats. */
function statusSlices(split: Dashboard["statusSplit"]) {
  const slices = new Map<string, number>();
  for (const { status, count } of split) {
    const label = status === "uploaded" || status === "processing" ? "Not yet checked" : STATUS_LABELS[status];
    slices.set(label, (slices.get(label) ?? 0) + count);
  }
  return [...slices].map(([label, value]) => ({ label, value }));
}

function Content({ data }: { data: Dashboard }) {
  const { kpis } = data;
  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
        <StatCard label="Awaiting review" value={String(kpis.awaitingReview)} hint="Claims needing a decision" icon={Inbox} />
        <StatCard
          label="Claimed value"
          value={formatCompactINR(kpis.claimedValue)}
          hint={formatINR(kpis.claimedValue)}
          icon={BadgeIndianRupee}
        />
        <StatCard
          label="Excess identified"
          value={formatCompactINR(kpis.excessIdentified)}
          hint={formatINR(kpis.excessIdentified)}
          icon={SearchCheck}
        />
        <StatCard
          label="Excess upheld"
          value={formatCompactINR(kpis.excessUpheld)}
          hint={`${formatINR(kpis.excessUpheld)} verified savings`}
          icon={CheckCheck}
        />
        <StatCard label="Average review time" value={`${kpis.avgReviewMinutes} min`} hint="Per submitted claim" icon={Timer} />
        <StatCard label="SLA breaches" value={String(kpis.slaBreaches)} hint="Open or finished late" icon={AlarmClock} />
      </dl>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Claims and flags by week received" className="lg:col-span-2">
          <LineChart
            categoryLabel="Week starting"
            summary="Line chart of claims received and flags raised in each of the last eight weeks."
            labels={data.weekly.map((w) => formatDate(w.weekStart))}
            series={[
              { label: "Claims", values: data.weekly.map((w) => w.claims) },
              { label: "Flags", values: data.weekly.map((w) => w.flags) },
            ]}
          />
        </Card>
        <Card title="Claim status">
          <DoughnutChart
            categoryLabel="Status"
            summary="Doughnut chart of claims by status."
            slices={statusSlices(data.statusSplit)}
          />
        </Card>
        <Card title="Excess identified by flag type" className="lg:col-span-3 2xl:col-span-1">
          <BarChart
            horizontal
            money
            categoryLabel="Flag type"
            summary="Bar chart of excess amount identified for each flag type."
            labels={data.excessByFlagType.map((e) => FLAG_TYPE_LABELS[e.flagType])}
            series={[{ label: "Excess", values: data.excessByFlagType.map((e) => e.amount) }]}
          />
        </Card>
        <Card title="My queue" className="lg:col-span-3 2xl:col-span-2" bodyClassName="p-0">
          <MyQueue claims={data.myQueue} />
        </Card>
      </div>
    </div>
  );
}

export function DashboardScreen() {
  const user = useUser();
  const query = useQuery({ queryKey: [...dashboardKeys.all, user.id], queryFn: api.dashboard });

  return (
    <>
      <PageHeader title="Dashboard" description={`Welcome back, ${user.name}.`} />
      <QueryView
        query={query}
        loading={
          <div role="status" className="space-y-4">
            <span className="sr-only">Loading dashboard…</span>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-24" />
              ))}
            </div>
            <Skeleton className="h-72" />
            <Skeleton className="h-72" />
          </div>
        }
      >
        {(data) => <Content data={data} />}
      </QueryView>
    </>
  );
}
