"use client";

import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { api } from "@/api/endpoints";
import type { Report } from "@/api/schema";
import { BarChart } from "@/components/charts";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { QueryView } from "@/components/ui/QueryView";
import { StatCard } from "@/components/ui/StatCard";
import { EmptyState } from "@/components/ui/States";
import { numericClass, tableClass, tdClass, thClass } from "@/components/ui/table";
import { cn } from "@/lib/utils/cn";
import { downloadCsv, type CsvRow } from "@/lib/utils/csv";
import { formatINR, formatMonth, formatPercent, toISODate } from "@/lib/utils/format";
import { CONDITION_LABELS, FLAG_TYPE_LABELS } from "@/lib/utils/labels";
import { reportKeys } from "../queryKeys";

function sections(report: Report): { name: string; rows: CsvRow[] }[] {
  return [
    {
      name: "Upheld by month",
      rows: [["Month", "Upheld (INR)"], ...report.byMonth.map((r) => [formatMonth(r.month), r.amount])],
    },
    {
      name: "Upheld by hospital",
      rows: [["Hospital", "Upheld (INR)"], ...report.byHospital.map((r) => [r.hospitalName, r.amount])],
    },
    {
      name: "Upheld by condition",
      rows: [["Condition", "Upheld (INR)"], ...report.byCondition.map((r) => [CONDITION_LABELS[r.condition], r.amount])],
    },
    {
      name: "Upheld by flag type",
      rows: [
        ["Flag type", "Upheld (INR)", "Flags decided", "Dismissed"],
        ...report.byFlagType.map((r) => [FLAG_TYPE_LABELS[r.flagType], r.amount, r.decided, r.dismissed]),
      ],
    },
    {
      name: "Reviewer productivity",
      rows: [
        ["Reviewer", "Claims reviewed", "Flags decided", "Average minutes", "Upheld (INR)"],
        ...report.productivity.map((r) => [
          r.name,
          r.claimsReviewed,
          r.flagsDecided,
          r.avgReviewMinutes,
          r.upheldAmount,
        ]),
      ],
    },
  ];
}

function exportReport(report: Report) {
  const rows = sections(report).flatMap((section): CsvRow[] => [[section.name], ...section.rows, []]);
  downloadCsv(`claimcheck-report-${toISODate(new Date())}.csv`, rows);
}

function Content({ report }: { report: Report }) {
  return (
    <div className="space-y-4">
      <dl className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Verified savings" value={formatINR(report.totalUpheld)} hint="Upheld and not reversed" />
        <StatCard
          label="False-positive rate"
          value={formatPercent(report.falsePositiveRate)}
          hint="Dismissed flags as a share of upheld and dismissed"
        />
        <StatCard label="Flags decided" value={String(report.decidedFlags)} hint="Upheld or dismissed" />
      </dl>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Upheld excess by month reviewed">
          <BarChart
            money
            categoryLabel="Month"
            summary="Bar chart of upheld excess by month."
            labels={report.byMonth.map((r) => formatMonth(r.month))}
            series={[{ label: "Upheld", values: report.byMonth.map((r) => r.amount) }]}
          />
        </Card>
        <Card title="Upheld excess by condition">
          <BarChart
            money
            categoryLabel="Condition"
            summary="Bar chart of upheld excess by condition."
            labels={report.byCondition.map((r) => CONDITION_LABELS[r.condition])}
            series={[{ label: "Upheld", values: report.byCondition.map((r) => r.amount) }]}
          />
        </Card>
        <Card title="Upheld excess by hospital">
          <BarChart
            money
            horizontal
            height={300}
            categoryLabel="Hospital"
            summary="Bar chart of upheld excess by hospital."
            labels={report.byHospital.map((r) => r.hospitalName)}
            series={[{ label: "Upheld", values: report.byHospital.map((r) => r.amount) }]}
          />
        </Card>
        <Card title="Upheld excess by flag type">
          <BarChart
            money
            horizontal
            height={300}
            categoryLabel="Flag type"
            summary="Bar chart of upheld excess by flag type."
            labels={report.byFlagType.map((r) => FLAG_TYPE_LABELS[r.flagType])}
            series={[{ label: "Upheld", values: report.byFlagType.map((r) => r.amount) }]}
          />
        </Card>
      </div>

      <Card title="Reviewer productivity" bodyClassName="p-0 overflow-x-auto">
        <table className={tableClass}>
          <thead>
            <tr>
              {["Reviewer", "Claims reviewed", "Flags decided", "Average minutes", "Upheld"].map((label, i) => (
                <th key={label} scope="col" className={cn(thClass, i > 0 && "text-right")}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {report.productivity.map((row) => (
              <tr key={row.userId}>
                <th scope="row" className={cn(tdClass, "text-left font-medium")}>
                  {row.name}
                </th>
                <td className={cn(tdClass, numericClass)}>{row.claimsReviewed}</td>
                <td className={cn(tdClass, numericClass)}>{row.flagsDecided}</td>
                <td className={cn(tdClass, numericClass)}>{row.claimsReviewed ? row.avgReviewMinutes : "No data"}</td>
                <td className={cn(tdClass, numericClass)}>{formatINR(row.upheldAmount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card title="False-positive rate by flag type" bodyClassName="p-0 overflow-x-auto">
        <table className={tableClass}>
          <thead>
            <tr>
              {["Flag type", "Decided", "Dismissed", "False-positive rate"].map((label, i) => (
                <th key={label} scope="col" className={cn(thClass, i > 0 && "text-right")}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {report.byFlagType.map((row) => (
              <tr key={row.flagType}>
                <th scope="row" className={cn(tdClass, "text-left font-medium")}>
                  {FLAG_TYPE_LABELS[row.flagType]}
                </th>
                <td className={cn(tdClass, numericClass)}>{row.decided}</td>
                <td className={cn(tdClass, numericClass)}>{row.dismissed}</td>
                <td className={cn(tdClass, numericClass)}>
                  {row.decided ? formatPercent(row.dismissed / row.decided) : "No data"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

export function ReportsScreen() {
  const query = useQuery({ queryKey: reportKeys.all, queryFn: api.reports });
  const report = query.data;
  return (
    <>
      <PageHeader
        title="Reports"
        description="Figures count submitted claims only."
        actions={
          <Button variant="primary" disabled={!report} onClick={() => report && exportReport(report)}>
            <Download aria-hidden className="size-4" />
            Export CSV
          </Button>
        }
      />
      <QueryView
        query={query}
        isEmpty={(data) => data.byMonth.length === 0}
        empty={<EmptyState title="No submitted claims yet" message="Reports fill in once claims are reviewed." />}
      >
        {(data) => <Content report={data} />}
      </QueryView>
    </>
  );
}
