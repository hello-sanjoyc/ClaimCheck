"use client";

import { FilePlus2 } from "lucide-react";
import Link from "next/link";
import { useUser } from "@/app/AuthContext";
import { Button, buttonClass } from "@/components/ui/Button";
import { inputClass } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { QueryView } from "@/components/ui/QueryView";
import { LoadingBlock } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/States";
import { can } from "@/lib/utils/permissions";
import { useClaimList, useQueueParams } from "../hooks/useClaimList";
import { ClaimFilters } from "./ClaimFilters";
import { ClaimsTable } from "./ClaimsTable";

export function ClaimsQueueScreen() {
  const user = useUser();
  const { params, update, reset } = useQueueParams();
  const query = useClaimList(params);

  return (
    <>
      <PageHeader
        title="Claims queue"
        description="Search, filter and open claims for review."
        actions={
          can(user.role, "claim:upload") && (
            <Link href="/claims/new" className={buttonClass("primary")}>
              <FilePlus2 aria-hidden className="size-4" />
              Upload claim
            </Link>
          )
        }
      />
      <div className="rounded-lg border border-line bg-surface">
        <ClaimFilters params={params} update={update} reset={reset} />
        <QueryView
          query={query}
          loading={
            <div className="p-4">
              <LoadingBlock rows={10} label="Loading claims" />
            </div>
          }
          isEmpty={(data) => data.total === 0}
          empty={
            <EmptyState
              title="No claims match these filters"
              message="Widen the date range or clear the filters."
              action={<Button onClick={reset}>Clear filters</Button>}
            />
          }
        >
          {(data) => (
            <div aria-busy={query.isFetching} className={query.isPlaceholderData ? "opacity-60" : undefined}>
              <ClaimsTable claims={data.items} params={params} update={update} />
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-2 px-4 py-2 text-sm text-muted">
                  Rows
                  <select
                    value={params.pageSize}
                    onChange={(event) => update({ pageSize: Number(event.target.value) })}
                    className={`${inputClass} w-20`}
                  >
                    {[10, 20, 50].map((size) => (
                      <option key={size}>{size}</option>
                    ))}
                  </select>
                </label>
                <div className="flex-1">
                  <Pagination
                    page={data.page}
                    pageSize={data.pageSize}
                    total={data.total}
                    onPage={(page) => update({ page })}
                  />
                </div>
              </div>
            </div>
          )}
        </QueryView>
      </div>
    </>
  );
}
