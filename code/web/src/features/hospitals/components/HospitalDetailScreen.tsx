"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { api } from "@/api/endpoints";
import type { HospitalDetail } from "@/api/schema";
import { RiskBadge, StatusBadge } from "@/components/badges";
import { BarChart } from "@/components/charts";
import { buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { QueryView } from "@/components/ui/QueryView";
import { EmptyState } from "@/components/ui/States";
import { numericClass, tableClass, tdClass, thClass } from "@/components/ui/table";
import { cn } from "@/lib/utils/cn";
import { formatDate, formatINR, formatPercent } from "@/lib/utils/format";
import { FLAG_TYPE_LABELS } from "@/lib/utils/labels";
import { hospitalKeys } from "../queryKeys";

function Content({ data }: { data: HospitalDetail }) {
  const { hospital, metrics, peers, recentClaims } = data;
  const comparisons = [
    { title: "Flag rate", own: metrics.flagRate * 100, peer: peers.flagRate * 100, text: (v: number) => formatPercent(v / 100) },
    { title: "Excess per claim", own: metrics.excessPerClaim, peer: peers.excessPerClaim, text: formatINR, money: true },
    { title: "Average length of stay (days)", own: metrics.avgLengthOfStay, peer: peers.avgLengthOfStay, text: (v: number) => `${v} days` },
  ];

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        {hospital.city} · Tier {hospital.tier} · {hospital.network === "in_network" ? "In network" : "Out of network"} ·{" "}
        {hospital.beds} beds · {metrics.claimCount} claims · {formatINR(metrics.excessAmount)} excess identified (peer
        average {formatINR(peers.excessAmount)})
      </p>
      <div className="grid gap-4 lg:grid-cols-3">
        {comparisons.map((item) => (
          <Card key={item.title} title={item.title}>
            <p className="mb-2 text-sm">
              <span className="text-2xl font-bold text-navy">{item.text(item.own)}</span>
              <span className="ml-2 text-muted">Peers {item.text(Math.round(item.peer * 10) / 10)}</span>
            </p>
            <BarChart
              height={160}
              money={item.money}
              categoryLabel="Group"
              summary={`${item.title}: ${hospital.name} is ${item.text(item.own)}, peers are ${item.text(Math.round(item.peer * 10) / 10)}.`}
              labels={["This hospital", "Peers"]}
              series={[{ label: item.title, values: [Math.round(item.own * 10) / 10, Math.round(item.peer * 10) / 10] }]}
            />
          </Card>
        ))}
      </div>
      <Card title="Excess by flag type against the peer average">
        <BarChart
          money
          categoryLabel="Flag type"
          summary={`Excess by flag type for ${hospital.name} compared with the average peer hospital.`}
          labels={data.excessByFlagType.map((e) => FLAG_TYPE_LABELS[e.flagType])}
          series={[
            { label: "This hospital", values: data.excessByFlagType.map((e) => e.hospital) },
            { label: "Peer average", values: data.excessByFlagType.map((e) => e.peers) },
          ]}
        />
      </Card>
      <Card title="Recent claims" bodyClassName="p-0 overflow-x-auto">
        {recentClaims.length === 0 ? (
          <EmptyState title="No claims from this hospital" />
        ) : (
          <table className={tableClass}>
            <thead>
              <tr>
                {["Claim", "Patient", "Status", "Risk", "Received", "Claimed"].map((label) => (
                  <th key={label} scope="col" className={cn(thClass, label === "Claimed" && "text-right")}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {recentClaims.map((claim) => (
                <tr key={claim.id}>
                  <th scope="row" className={cn(tdClass, "text-left")}>
                    <Link href={`/claims/${claim.id}`} className="font-semibold text-teal-dark underline underline-offset-2">
                      {claim.id}
                    </Link>
                  </th>
                  <td className={tdClass}>{claim.patient.maskedName}</td>
                  <td className={tdClass}>
                    <StatusBadge status={claim.status} />
                  </td>
                  <td className={tdClass}>
                    <RiskBadge score={claim.riskScore} checked={claim.pipelineStage === "ready"} />
                  </td>
                  <td className={tdClass}>{formatDate(claim.receivedAt)}</td>
                  <td className={cn(tdClass, numericClass)}>{formatINR(claim.claimedAmount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

export function HospitalDetailScreen({ hospitalId }: { hospitalId: string }) {
  const query = useQuery({ queryKey: hospitalKeys.detail(hospitalId), queryFn: () => api.hospital(hospitalId) });
  return (
    <>
      <PageHeader
        title={query.data?.hospital.name ?? "Hospital"}
        actions={
          <Link href="/hospitals" className={buttonClass("secondary")}>
            <ArrowLeft aria-hidden className="size-4" />
            All hospitals
          </Link>
        }
      />
      <QueryView query={query}>{(data) => <Content data={data} />}</QueryView>
    </>
  );
}
