"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { api, type AuditParams } from "@/api/endpoints";
import type { AuditEvent } from "@/api/schema";
import { Button } from "@/components/ui/Button";
import { Field, inputClass } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { QueryView } from "@/components/ui/QueryView";
import { EmptyState } from "@/components/ui/States";
import { tableClass, tdClass, thClass } from "@/components/ui/table";
import { userKeys } from "@/features/users/queryKeys";
import { auditActionSchema } from "@/lib/schemas";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format";
import { AUDIT_ACTION_LABELS, ROLE_LABELS } from "@/lib/utils/labels";
import { auditKeys } from "../queryKeys";

/** Claim and flag entries link back to the claim they belong to. */
function EntityLink({ event }: { event: AuditEvent }) {
  const claimId = event.entityType === "claim" || event.entityType === "flag" ? /CLM-\d+/.exec(event.entityId)?.[0] : null;
  if (!claimId) return <>{event.entityId}</>;
  return (
    <Link href={`/claims/${claimId}`} className="text-teal-dark underline underline-offset-2">
      {event.entityId}
    </Link>
  );
}

export function AuditScreen() {
  const [params, setParams] = useState<AuditParams>({ page: 1 });
  const users = useQuery({ queryKey: userKeys.all, queryFn: api.users });
  const query = useQuery({
    queryKey: auditKeys.list(params),
    queryFn: () => api.audit(params),
    placeholderData: keepPreviousData,
  });

  const filter = (patch: AuditParams) => setParams((current) => ({ ...current, ...patch, page: 1 }));

  return (
    <>
      <PageHeader title="Audit log" description="Who did what and when. Entries cannot be edited or removed." />
      <div className="rounded-lg border border-line bg-surface">
        <form
          role="search"
          aria-label="Filter the audit log"
          onSubmit={(event) => event.preventDefault()}
          className="grid grid-cols-2 gap-3 border-b border-line p-4 md:grid-cols-3 xl:grid-cols-6"
        >
          <Field label="Search">
            {(control) => (
              <input
                {...control}
                type="search"
                placeholder="Claim, flag, text"
                value={params.search ?? ""}
                onChange={(event) => filter({ search: event.target.value })}
                className={inputClass}
              />
            )}
          </Field>
          <Field label="Person">
            {(control) => (
              <select
                {...control}
                value={params.actorId ?? ""}
                onChange={(event) => filter({ actorId: event.target.value })}
                className={inputClass}
              >
                <option value="">Everyone</option>
                <option value="system">System</option>
                {users.data?.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Action">
            {(control) => (
              <select
                {...control}
                value={params.action ?? ""}
                onChange={(event) => filter({ action: event.target.value })}
                className={inputClass}
              >
                <option value="">All actions</option>
                {auditActionSchema.options.map((a) => (
                  <option key={a} value={a}>
                    {AUDIT_ACTION_LABELS[a]}
                  </option>
                ))}
              </select>
            )}
          </Field>
          {(["from", "to"] as const).map((key) => (
            <Field key={key} label={key === "from" ? "From" : "To"}>
              {(control) => (
                <input
                  {...control}
                  type="date"
                  value={params[key] ?? ""}
                  onChange={(event) => filter({ [key]: event.target.value })}
                  className={inputClass}
                />
              )}
            </Field>
          ))}
          <div className="flex items-end">
            <Button onClick={() => setParams({ page: 1 })}>Clear</Button>
          </div>
        </form>

        <QueryView
          query={query}
          isEmpty={(data) => data.total === 0}
          empty={<EmptyState title="No entries match these filters" />}
        >
          {(data) => (
            <>
              <div className="overflow-x-auto">
                <table className={tableClass}>
                  <caption className="sr-only">Audit entries, newest first</caption>
                  <thead>
                    <tr>
                      {["When", "Who", "Action", "Item", "Detail"].map((label) => (
                        <th key={label} scope="col" className={thClass}>
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((event) => (
                      <tr key={event.id}>
                        <td className={cn(tdClass, "whitespace-nowrap")}>{formatDateTime(event.at)}</td>
                        <td className={tdClass}>
                          {event.actorName}
                          {event.actorRole && (
                            <span className="block text-xs text-muted">{ROLE_LABELS[event.actorRole]}</span>
                          )}
                        </td>
                        <td className={tdClass}>{AUDIT_ACTION_LABELS[event.action]}</td>
                        <td className={cn(tdClass, "whitespace-nowrap")}>
                          <EntityLink event={event} />
                        </td>
                        <td className={tdClass}>{event.summary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                page={data.page}
                pageSize={data.pageSize}
                total={data.total}
                onPage={(page) => setParams((current) => ({ ...current, page }))}
              />
            </>
          )}
        </QueryView>
      </div>
    </>
  );
}
