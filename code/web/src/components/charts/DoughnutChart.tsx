"use client";

import { Doughnut } from "react-chartjs-2";
import { ChartFrame } from "./ChartFrame";
import { SERIES } from "./theme";

interface Props {
  slices: { label: string; value: number }[];
  summary: string;
  categoryLabel: string;
}

export function DoughnutChart({ slices, summary, categoryLabel }: Props) {
  // HTML legend with counts, so identity never depends on colour alone.
  const legend = (
    <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
      {slices.map((slice, i) => (
        <li key={slice.label} className="flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 shrink-0 rounded-sm" style={{ background: SERIES[i % SERIES.length] }} />
          <span className="min-w-0 flex-1">{slice.label}</span>
          <span className="font-semibold tabular-nums">{slice.value}</span>
        </li>
      ))}
    </ul>
  );

  return (
    <ChartFrame
      summary={summary}
      height={180}
      legend={legend}
      table={{ columns: [categoryLabel, "Claims"], rows: slices.map((s) => [s.label, s.value]) }}
    >
      <Doughnut
        data={{
          labels: slices.map((s) => s.label),
          datasets: [
            {
              data: slices.map((s) => s.value),
              backgroundColor: slices.map((_, i) => SERIES[i % SERIES.length]),
              borderColor: "#ffffff",
              borderWidth: 2,
            },
          ],
        }}
        options={{ responsive: true, maintainAspectRatio: false, cutout: "62%", plugins: { legend: { display: false } } }}
      />
    </ChartFrame>
  );
}
