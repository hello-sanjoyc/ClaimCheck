import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { LoadingBlock } from "./Skeleton";
import { EmptyState, ErrorState } from "./States";

interface Props<T> {
  query: UseQueryResult<T, Error>;
  children: (data: T) => ReactNode;
  loading?: ReactNode;
  isEmpty?: (data: T) => boolean;
  empty?: ReactNode;
}

export function QueryView<T>({ query, children, loading, isEmpty, empty }: Props<T>) {
  // Data already on screen stays there if a later refetch fails.
  if (query.data === undefined) {
    if (query.isError) return <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />;
    return <>{loading ?? <LoadingBlock />}</>;
  }
  if (isEmpty?.(query.data)) return <>{empty ?? <EmptyState title="Nothing here yet" />}</>;
  return <>{children(query.data)}</>;
}
