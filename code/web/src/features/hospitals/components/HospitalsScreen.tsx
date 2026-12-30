"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowUp } from "lucide-react";
import Link from "next/link";
import { api } from "@/api/endpoints";
import type { HospitalWithMetrics } from "@/api/schema";
import { BarChart } from "@/components/charts";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { QueryView } from "@/components/ui/QueryView";
import { numericClass, tableClass, tdClass, thClass } from "@/components/ui/table";
import { cn } from "@/lib/utils/cn";
import { formatINR, formatPercent } from "@/lib/utils/format";
import { hospitalKeys } from "../queryKeys";

function VsAverage({ value, average, text }: { value: number; average: number; text: string }) {
  const above = value > average;
  const Icon = above ? ArrowUp : ArrowDown;
  return (
    <span className="whitespace-nowrap">
      {text}
      <span className={cn("ml-1 inline-flex items-center text-xs", above ? "text-danger" : "text-ok")}>
        <Icon aria-hidden className="size-3" />
        {above ? "above" : "at or below"} avg
      </span>
    </span>
  );
}

function Content({ hospitals }: { hospitals: HospitalWithMetrics[] }) {
  const mean = (pick: (h: HospitalWithMetrics) => number) =>
    hospitals.reduce((sum, h) => sum + pick(h), 0) / hospitals.length;
  const flagRate = mean((h) => h.metrics.flagRate);
  const stay = mean((h) => h.metrics.avgLengthOfStay);
  const excess = mean((h) => h.metrics.excessPerClaim);

  return (
    <div className="space-y-4">
      <Card title="Hospital comparison" bodyClassName="p-0 overflow-x-auto">
        <table className={tableClass}>
          <thead>
            <tr>
              {["Hospital", "Tier and network"].map((label) => (
                <th key={label} scope="col" className={thClass}>
                  {label}
                </th>
              ))}
              {["Claims", "Flag rate", "Excess per claim", "Excess identified", "Avg stay"].map((label) => (
                <th key={label} scope="col" className={cn(thClass, "text-right")}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {hospitals.map((h) => (
              <tr key={h.id} className="hover:bg-offwhite">
                <th scope="row" className={cn(tdClass, "text-left")}>
                  <Link href={`/hospitals/${h.id}`} className="font-semibold text-teal-dark underline underline-offset-2">
                    {h.name}
                  </Link>
                  <span className="block text-xs font-normal text-muted">{h.city}</span>
                </th>
                <td className={tdClass}>
                  Tier {h.tier}
                  <span className="block text-xs text-muted">
                    {h.network === "in_network" ? "In network" : "Out of network"}
                  </span>
                </td>
                <td className={cn(tdClass, numericClass)}>{h.metrics.claimCount}</td>
                <td className={cn(tdClass, numericClass)}>
                  <VsAverage value={h.metrics.flagRate} average={flagRate} text={formatPercent(h.metrics.flagRate)} />
                </td>
                <td className={cn(tdClass, numericClass)}>
                  <VsAverage
                    value={h.metrics.excessPerClaim}
                    average={excess}
                    text={formatINR(h.metrics.excessPerClaim)}
                  />
                </td>
                <td className={cn(tdClass, numericClass)}>{formatINR(h.metrics.excessAmount)}</td>
                <td className={cn(tdClass, numericClass)}>
                  <VsAverage
                    value={h.metrics.avgLengthOfStay}
                    average={stay}
                    text={`${h.metrics.avgLengthOfStay} days`}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card title="Excess identified and upheld by hospital">
        <BarChart
          money
          horizontal
          height={340}
          categoryLabel="Hospital"
          summary="Bar chart comparing excess identified and excess upheld for each hospital."
          labels={hospitals.map((h) => h.name)}
          series={[
            { label: "Identified", values: hospitals.map((h) => h.metrics.excessAmount) },
            { label: "Upheld", values: hospitals.map((h) => h.metrics.upheldAmount) },
          ]}
        />
      </Card>
    </div>
  );
}

export function HospitalsScreen() {
  const query = useQuery({ queryKey: hospitalKeys.list(), queryFn: api.hospitals });
  return (
    <>
      <PageHeader title="Hospitals" description="Flag rate is the share of bill lines with at least one flag." />
      <QueryView query={query} isEmpty={(data) => data.length === 0}>
        {(data) => <Content hospitals={data} />}
      </QueryView>
    </>
  );
}
