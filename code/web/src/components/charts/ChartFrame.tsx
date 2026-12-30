import type { ReactNode } from "react";
import { numericClass, tableClass, tdClass, thClass } from "@/components/ui/table";
import { cn } from "@/lib/utils/cn";

export interface ChartTable {
  columns: string[];
  rows: (string | number)[][];
}

interface Props {
  /** Read by screen readers in place of the drawing. */
  summary: string;
  table: ChartTable;
  children: ReactNode;
  height?: number;
  legend?: ReactNode;
}

export function ChartFrame({ summary, table, children, height = 240, legend }: Props) {
  return (
    <figure>
      <div role="img" aria-label={summary} className="relative" style={{ height }}>
        {children}
      </div>
      {legend}
      <details className="mt-2 text-sm">
        <summary className="text-xs font-semibold text-teal-dark">View as table</summary>
        <div className="mt-2 max-h-56 overflow-auto">
          <table className={tableClass}>
            <caption className="sr-only">{summary}</caption>
            <thead>
              <tr>
                {table.columns.map((column, i) => (
                  <th key={column} scope="col" className={cn(thClass, i > 0 && "text-right")}>
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map(([head, ...cells]) => (
                <tr key={head}>
                  <th scope="row" className={cn(tdClass, "text-left font-normal")}>
                    {head}
                  </th>
                  {cells.map((cell, i) => (
                    <td key={i} className={cn(tdClass, numericClass)}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
