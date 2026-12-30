import { Flag as FlagIcon } from "lucide-react";
import type { BillLine, Flag } from "@/api/schema";
import { Card } from "@/components/ui/Card";
import { numericClass, tableClass, tdClass, thClass } from "@/components/ui/table";
import { cn } from "@/lib/utils/cn";
import { formatINR } from "@/lib/utils/format";
import { CATEGORY_LABELS, FLAG_TYPE_LABELS } from "@/lib/utils/labels";

interface Props {
  lines: BillLine[];
  flags: Flag[];
  selectedLineId: string | undefined;
  onSelectFlag: (flagId: string) => void;
}

export function BillLinesPanel({ lines, flags, selectedLineId, onSelectFlag }: Props) {
  return (
    <Card title="Bill lines" bodyClassName="p-0 overflow-auto xl:max-h-[calc(100vh-10rem)]">
      <table className={tableClass}>
        <thead>
          <tr>
            <th scope="col" className={thClass}>
              Item
            </th>
            <th scope="col" className={cn(thClass, "text-right")}>
              Ceiling
            </th>
            <th scope="col" className={cn(thClass, "text-right")}>
              Amount
            </th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => {
            const own = flags.filter((f) => f.billLineId === line.id);
            const first = own[0];
            return (
              <tr
                key={line.id}
                className={cn(
                  first && "bg-amber-tint",
                  line.id === selectedLineId && "bg-teal-tint outline-2 -outline-offset-2 outline-teal",
                )}
              >
                <td className={tdClass}>
                  <span className="font-medium text-navy">{line.description}</span>
                  <span className="block text-xs text-muted">
                    {CATEGORY_LABELS[line.category]} · {line.quantity} × {formatINR(line.unitPrice)}
                  </span>
                  {own.map((flag) => (
                    <button
                      key={flag.id}
                      type="button"
                      onClick={() => onSelectFlag(flag.id)}
                      className={cn(
                        "mt-1 mr-1 inline-flex items-center gap-1 rounded border border-amber bg-surface px-1.5 py-0.5 text-xs font-medium text-amber-ink",
                        flag.decision === "dismissed" && "border-line text-muted line-through",
                      )}
                    >
                      <FlagIcon aria-hidden className="size-3" />
                      {FLAG_TYPE_LABELS[flag.type]}
                    </button>
                  ))}
                </td>
                <td className={cn(tdClass, numericClass, "text-muted")}>
                  {line.allowedCeiling === null ? "None" : formatINR(line.allowedCeiling)}
                </td>
                <td className={cn(tdClass, numericClass, "font-semibold")}>{formatINR(line.amount)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}
