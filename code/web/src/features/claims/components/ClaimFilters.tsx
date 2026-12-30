import { useQuery } from "@tanstack/react-query";
import { FilterX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api } from "@/api/endpoints";
import type { ClaimListParams } from "@/api/schema";
import { Button } from "@/components/ui/Button";
import { Field, inputClass } from "@/components/ui/Field";
import { hospitalKeys } from "@/features/hospitals/queryKeys";
import { claimStatusSchema, conditionSchema, riskBandSchema } from "@/lib/schemas";
import { CONDITION_LABELS, STATUS_LABELS } from "@/lib/utils/labels";

interface Props {
  params: ClaimListParams;
  update: (patch: Partial<ClaimListParams>) => void;
  reset: () => void;
}

const RISK_LABELS = { low: "Low (under 40)", medium: "Medium (40–69)", high: "High (70 and above)" };

function SearchBox({ value, onSearch }: { value: string; onSearch: (value: string) => void }) {
  const [text, setText] = useState(value);
  const [urlValue, setUrlValue] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Back, forward and "Clear" change the URL from outside this box.
  if (value !== urlValue) {
    setUrlValue(value);
    setText(value);
  }
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <Field label="Search">
      {(control) => (
        <input
          {...control}
          type="search"
          value={text}
          placeholder="Claim, patient, policy, hospital"
          onChange={(event) => {
            const next = event.target.value;
            setText(next);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => onSearch(next), 300);
          }}
          className={inputClass}
        />
      )}
    </Field>
  );
}

export function ClaimFilters({ params, update, reset }: Props) {
  const hospitals = useQuery({ queryKey: hospitalKeys.list(), queryFn: api.hospitals });

  function select<K extends "status" | "hospitalId" | "condition" | "risk">(
    label: string,
    key: K,
    options: [string, string][],
  ) {
    return (
      <Field label={label}>
        {(control) => (
          <select
            {...control}
            value={params[key] ?? ""}
            onChange={(event) =>
              update({ [key]: (event.target.value || undefined) as ClaimListParams[K] } as Partial<ClaimListParams>)
            }
            className={inputClass}
          >
            <option value="">All</option>
            {options.map(([value, text]) => (
              <option key={value} value={value}>
                {text}
              </option>
            ))}
          </select>
        )}
      </Field>
    );
  }

  return (
    <form
      role="search"
      aria-label="Filter claims"
      onSubmit={(event) => event.preventDefault()}
      className="grid grid-cols-2 gap-3 border-b border-line p-4 md:grid-cols-4 2xl:grid-cols-8"
    >
      <div className="col-span-2 md:col-span-1">
        <SearchBox value={params.search} onSearch={(search) => update({ search })} />
      </div>
      {select("Status", "status", claimStatusSchema.options.map((s) => [s, STATUS_LABELS[s]]))}
      {select("Hospital", "hospitalId", (hospitals.data ?? []).map((h) => [h.id, h.name]))}
      {select("Condition", "condition", conditionSchema.options.map((c) => [c, CONDITION_LABELS[c]]))}
      {select("Risk", "risk", riskBandSchema.options.map((r) => [r, RISK_LABELS[r]]))}
      {(["from", "to"] as const).map((key) => (
        <Field key={key} label={key === "from" ? "Received from" : "Received to"}>
          {(control) => (
            <input
              {...control}
              type="date"
              value={params[key] ?? ""}
              onChange={(event) => update({ [key]: event.target.value || undefined })}
              className={inputClass}
            />
          )}
        </Field>
      ))}
      <div className="flex items-end">
        <Button onClick={reset}>
          <FilterX aria-hidden className="size-4" />
          Clear
        </Button>
      </div>
    </form>
  );
}
