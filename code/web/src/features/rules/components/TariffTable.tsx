import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { api } from "@/api/endpoints";
import { ApiError } from "@/api/interceptors";
import type { TariffBody, TariffItem } from "@/api/schema";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field, inputClass } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { QueryView } from "@/components/ui/QueryView";
import { EmptyState } from "@/components/ui/States";
import { numericClass, tableClass, tdClass, thClass } from "@/components/ui/table";
import { useToast } from "@/components/ui/Toast";
import { auditKeys } from "@/features/audit/queryKeys";
import { billLineCategorySchema, tariffBodySchema } from "@/lib/schemas";
import { cn } from "@/lib/utils/cn";
import { formatINR } from "@/lib/utils/format";
import { CATEGORY_LABELS } from "@/lib/utils/labels";
import { ruleKeys } from "../queryKeys";

function useTariffMutation<T>(mutationFn: (input: T) => Promise<TariffItem>, verb: string, onDone: () => void) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn,
    onSuccess: (item) => {
      toast(`${item.code} ${verb}`);
      onDone();
    },
    onError: (error) => toast(error.message, "error"),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: auditKeys.all });
      return queryClient.invalidateQueries({ queryKey: ruleKeys.tariffs });
    },
  });
}

/** `item` is null when adding. */
function TariffDialog({ item, onClose }: { item: TariffItem | null; onClose: () => void }) {
  const [values, setValues] = useState({
    code: item?.code ?? "",
    description: item?.description ?? "",
    category: item?.category ?? "medicine",
    ceiling: item ? String(item.ceiling) : "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof TariffBody, string>>>({});
  const save = useTariffMutation(
    (body: TariffBody) => (item ? api.updateTariff(item.id, body) : api.createTariff(body)),
    "saved",
    onClose,
  );

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = tariffBodySchema.safeParse(values);
    if (!result.success) {
      setErrors(Object.fromEntries(result.error.issues.map((issue) => [issue.path[0], issue.message])));
      return;
    }
    setErrors({});
    save.mutate(result.data, {
      onError: (error) => {
        if (error instanceof ApiError) setErrors(error.fieldErrors);
      },
    });
  }

  const input = (key: "code" | "description" | "ceiling", label: string, type = "text") => (
    <Field label={label} error={errors[key]}>
      {(control) => (
        <input
          {...control}
          type={type}
          value={values[key]}
          onChange={(event) => setValues({ ...values, [key]: event.target.value })}
          className={inputClass}
        />
      )}
    </Field>
  );

  return (
    <Modal title={item ? `Edit ${item.code}` : "Add tariff item"} onClose={onClose}>
      <form noValidate onSubmit={submit} className="space-y-3">
        {input("code", "Code")}
        {input("description", "Description")}
        <Field label="Category">
          {(control) => (
            <select
              {...control}
              value={values.category}
              onChange={(event) =>
                setValues({ ...values, category: billLineCategorySchema.parse(event.target.value) })
              }
              className={inputClass}
            >
              {billLineCategorySchema.options.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABELS[c]}
                </option>
              ))}
            </select>
          )}
        </Field>
        {input("ceiling", "Ceiling price (₹)", "number")}
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={save.isPending}>
            {save.isPending ? "Saving…" : "Save item"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function RemoveDialog({ item, onClose }: { item: TariffItem; onClose: () => void }) {
  const remove = useTariffMutation((id: string) => api.deleteTariff(id), "removed", onClose);
  return (
    <Modal title={`Remove ${item.code}?`} onClose={onClose}>
      <p className="text-sm">
        {item.description} will have no ceiling on claims uploaded after this. Existing claims do not change.
      </p>
      <div className="mt-4 flex justify-end gap-2">
        <Button onClick={onClose}>Keep item</Button>
        <Button variant="danger" disabled={remove.isPending} onClick={() => remove.mutate(item.id)}>
          Remove item
        </Button>
      </div>
    </Modal>
  );
}

export function TariffTable() {
  const query = useQuery({ queryKey: ruleKeys.tariffs, queryFn: api.tariffs });
  const [editing, setEditing] = useState<TariffItem | null | undefined>(undefined);
  const [removing, setRemoving] = useState<TariffItem | null>(null);

  return (
    <Card
      title="Tariff and ceiling items"
      bodyClassName="p-0 overflow-x-auto"
      actions={
        <Button size="sm" variant="primary" onClick={() => setEditing(null)}>
          <Plus aria-hidden className="size-3.5" />
          Add item
        </Button>
      }
    >
      <QueryView query={query} isEmpty={(data) => data.length === 0} empty={<EmptyState title="No tariff items" />}>
        {(items) => (
          <table className={tableClass}>
            <thead>
              <tr>
                {["Code", "Description", "Category", "Ceiling", "Actions"].map((label) => (
                  <th key={label} scope="col" className={cn(thClass, label === "Ceiling" && "text-right")}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <th scope="row" className={cn(tdClass, "text-left font-mono text-xs")}>
                    {item.code}
                  </th>
                  <td className={tdClass}>{item.description}</td>
                  <td className={tdClass}>{CATEGORY_LABELS[item.category]}</td>
                  <td className={cn(tdClass, numericClass)}>{formatINR(item.ceiling)}</td>
                  <td className={cn(tdClass, "whitespace-nowrap")}>
                    <Button size="sm" variant="ghost" aria-label={`Edit ${item.code}`} onClick={() => setEditing(item)}>
                      <Pencil aria-hidden className="size-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" aria-label={`Remove ${item.code}`} onClick={() => setRemoving(item)}>
                      <Trash2 aria-hidden className="size-3.5 text-danger" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </QueryView>
      {editing !== undefined && <TariffDialog item={editing} onClose={() => setEditing(undefined)} />}
      {removing && <RemoveDialog item={removing} onClose={() => setRemoving(null)} />}
    </Card>
  );
}
