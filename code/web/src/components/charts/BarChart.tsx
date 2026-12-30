"use client";

import { Bar } from "react-chartjs-2";
import { formatCompactINR, formatINR } from "@/lib/utils/format";
import { ChartFrame } from "./ChartFrame";
import { GRID, SERIES } from "./theme";

interface Props {
  labels: string[];
  series: { label: string; values: number[] }[];
  summary: string;
  categoryLabel: string;
  money?: boolean;
  horizontal?: boolean;
  height?: number;
}

export function BarChart({ labels, series, summary, categoryLabel, money, horizontal, height }: Props) {
  const format = (value: number) => (money ? formatINR(value) : String(value));
  const valueAxis = {
    beginAtZero: true,
    grid: { color: GRID },
    ticks: money ? { callback: (value: string | number) => formatCompactINR(Number(value)) } : { precision: 0 },
  };
  const categoryAxis = { grid: { display: false } };

  return (
    <ChartFrame
      summary={summary}
      height={height}
      table={{
        columns: [categoryLabel, ...series.map((s) => s.label)],
        rows: labels.map((label, i) => [label, ...series.map((s) => format(s.values[i] ?? 0))]),
      }}
    >
      <Bar
        data={{
          labels,
          datasets: series.map((s, i) => ({
            label: s.label,
            data: s.values,
            backgroundColor: SERIES[i % SERIES.length],
            borderRadius: 4,
            maxBarThickness: 28,
          })),
        }}
        options={{
          indexAxis: horizontal ? "y" : "x",
          responsive: true,
          maintainAspectRatio: false,
          datasets: { bar: { categoryPercentage: 0.75, barPercentage: 0.9 } },
          plugins: {
            legend: { display: series.length > 1, position: "top", align: "end" },
            tooltip: {
              callbacks: {
                label: (item) => `${item.dataset.label}: ${format(Number(horizontal ? item.parsed.x : item.parsed.y))}`,
              },
            },
          },
          scales: horizontal ? { x: valueAxis, y: categoryAxis } : { x: categoryAxis, y: valueAxis },
        }}
      />
    </ChartFrame>
  );
}
