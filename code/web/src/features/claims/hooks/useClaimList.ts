import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { api } from "@/api/endpoints";
import type { ClaimListParams } from "@/api/schema";
import { claimListParamsSchema } from "@/lib/schemas";
import { claimKeys } from "../queryKeys";

/** Filter, sort and page state lives in the URL, so views can be shared and reloaded. */
export function useQueueParams() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const params = claimListParamsSchema.parse(Object.fromEntries(searchParams));

  function update(patch: Partial<ClaimListParams>) {
    const next = new URLSearchParams(window.location.search);
    if (!("page" in patch)) next.delete("page");
    for (const [key, value] of Object.entries(patch)) {
      if (value === undefined || value === "") next.delete(key);
      else next.set(key, String(value));
    }
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  const reset = () => router.replace(pathname, { scroll: false });

  return { params, update, reset };
}

export const useClaimList = (params: ClaimListParams) =>
  useQuery({
    queryKey: claimKeys.list(params),
    queryFn: ({ signal }) => api.claims(params, signal),
    placeholderData: keepPreviousData,
  });
