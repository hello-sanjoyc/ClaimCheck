import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { api } from "@/api/endpoints";
import type { Rule, RulePatch } from "@/api/schema";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field, inputClass } from "@/components/ui/Field";
import { QueryView } from "@/components/ui/QueryView";
import { EmptyState } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { auditKeys } from "@/features/audit/queryKeys";
import { rulePatchSchema } from "@/lib/schemas";
import { ruleKeys } from "../queryKeys";

function RuleRow({ rule }: { rule: Rule }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [threshold, setThreshold] = useState(String(rule.threshold));
  const [error, setError] = useState<string>();

  const save = useMutation({
    mutationFn: (patch: RulePatch) => api.updateRule(rule.id, patch),
    onSuccess: (saved) => toast(`${saved.name} saved`),
    onError: (cause) => toast(cause.message, "error"),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: auditKeys.all });
      return queryClient.invalidateQueries({ queryKey: ruleKeys.rules });
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = rulePatchSchema.safeParse({ threshold: threshold.trim() === "" ? undefined : Number(threshold) });
    if (!result.success || result.data.threshold === undefined) {
      setError(result.error?.issues[0]?.message ?? "Enter a number");
      return;
    }
    setError(undefined);
    save.mutate(result.data);
  }

  return (
    <li className="grid gap-3 px-4 py-3 md:grid-cols-[minmax(0,1fr)_auto_auto] md:items-center">
      <div>
        <p className="flex flex-wrap items-center gap-2 font-semibold text-navy">
          {rule.name}
          <Badge tone={rule.enabled ? "ok" : "neutral"} label={rule.enabled ? "Enabled" : "Disabled"} />
        </p>
        <p className="text-sm text-muted">{rule.description}</p>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          role="switch"
          checked={rule.enabled}
          disabled={save.isPending}
          onChange={(event) => save.mutate({ enabled: event.target.checked })}
          className="size-4 accent-teal"
        />
        <span>
          Run check<span className="sr-only"> for {rule.name}</span>
        </span>
      </label>
      <form noValidate onSubmit={submit} className="flex items-end gap-2">
        <div className="w-44">
          <Field
            label={rule.thresholdKind === "tolerance_percent" ? "Tolerance above ceiling (%)" : "Minimum excess (₹)"}
            error={error}
          >
            {(control) => (
              <input
                {...control}
                type="number"
                min={0}
                value={threshold}
                onChange={(event) => setThreshold(event.target.value)}
                className={inputClass}
              />
            )}
          </Field>
        </div>
        <Button type="submit" disabled={save.isPending || threshold === String(rule.threshold)}>
          Save<span className="sr-only"> threshold for {rule.name}</span>
        </Button>
      </form>
    </li>
  );
}

export function RulesList() {
  const query = useQuery({ queryKey: ruleKeys.rules, queryFn: api.rules });
  return (
    <Card title="Checks" bodyClassName="p-0">
      <QueryView query={query} isEmpty={(data) => data.length === 0} empty={<EmptyState title="No checks configured" />}>
        {(rules) => (
          <ul className="divide-y divide-line">
            {rules.map((rule) => (
              <RuleRow key={rule.id} rule={rule} />
            ))}
          </ul>
        )}
      </QueryView>
    </Card>
  );
}
