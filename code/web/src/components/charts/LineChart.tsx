"use client";

import { Line } from "react-chartjs-2";
import { ChartFrame } from "./ChartFrame";
import { GRID, SERIES } from "./theme";

interface Props {
  labels: string[];
  series: { label: string; values: number[] }[];
  summary: string;
  categoryLabel: string;
}

export function LineChart({ labels, series, summary, categoryLabel }: Props) {
  return (
    <ChartFrame
      summary={summary}
      table={{
        columns: [categoryLabel, ...series.map((s) => s.label)],
        rows: labels.map((label, i) => [label, ...series.map((s) => s.values[i] ?? 0)]),
      }}
    >
      <Line
        data={{
          labels,
          datasets: series.map((s, i) => ({
            label: s.label,
            data: s.values,
            borderColor: SERIES[i % SERIES.length],
            backgroundColor: SERIES[i % SERIES.length],
            borderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6,
            pointStyle: i === 0 ? "circle" : "rectRot",
            borderDash: i === 0 ? [] : [6, 3],
          })),
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: "index", intersect: false },
          plugins: { legend: { position: "top", align: "end", labels: { usePointStyle: true, boxHeight: 7 } } },
          scales: {
            x: { grid: { display: false } },
            y: { beginAtZero: true, grid: { color: GRID }, ticks: { precision: 0 } },
          },
        }}
      />
    </ChartFrame>
  );
}
