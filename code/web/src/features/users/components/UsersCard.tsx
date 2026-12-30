import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useUser } from "@/app/AuthContext";
import { api } from "@/api/endpoints";
import type { User, UserPatch } from "@/api/schema";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { inputClass } from "@/components/ui/Field";
import { QueryView } from "@/components/ui/QueryView";
import { EmptyState } from "@/components/ui/States";
import { tableClass, tdClass, thClass } from "@/components/ui/table";
import { useToast } from "@/components/ui/Toast";
import { auditKeys } from "@/features/audit/queryKeys";
import { roleSchema } from "@/lib/schemas";
import { cn } from "@/lib/utils/cn";
import { ROLE_LABELS } from "@/lib/utils/labels";
import { can } from "@/lib/utils/permissions";
import { userKeys } from "../queryKeys";

export function UsersCard() {
  const me = useUser();
  const manage = can(me.role, "users:manage");
  const queryClient = useQueryClient();
  const toast = useToast();
  const query = useQuery({ queryKey: userKeys.all, queryFn: api.users });

  const update = useMutation({
    mutationFn: ({ id, ...patch }: UserPatch & { id: string }) => api.updateUser(id, patch),
    onSuccess: (user) => toast(`${user.name} updated`),
    onError: (error) => toast(error.message, "error"),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: auditKeys.all });
      return queryClient.invalidateQueries({ queryKey: userKeys.all });
    },
  });

  const editable = (user: User) => manage && user.id !== me.id;

  return (
    <Card title="Users" bodyClassName="p-0 overflow-x-auto">
      <QueryView query={query} isEmpty={(data) => data.length === 0} empty={<EmptyState title="No users" />}>
        {(users) => (
          <table className={tableClass}>
            <thead>
              <tr>
                {["Name", "Role", "Access"].map((label) => (
                  <th key={label} scope="col" className={thClass}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <th scope="row" className={cn(tdClass, "text-left font-medium")}>
                    {user.name}
                    {user.id === me.id && <span className="text-muted"> (you)</span>}
                    <span className="block text-xs font-normal text-muted">{user.email}</span>
                  </th>
                  <td className={tdClass}>
                    {editable(user) ? (
                      <select
                        aria-label={`Role for ${user.name}`}
                        value={user.role}
                        disabled={update.isPending}
                        onChange={(event) => update.mutate({ id: user.id, role: roleSchema.parse(event.target.value) })}
                        className={cn(inputClass, "w-36")}
                      >
                        {roleSchema.options.map((role) => (
                          <option key={role} value={role}>
                            {ROLE_LABELS[role]}
                          </option>
                        ))}
                      </select>
                    ) : (
                      ROLE_LABELS[user.role]
                    )}
                  </td>
                  <td className={tdClass}>
                    {editable(user) ? (
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={user.active}
                          disabled={update.isPending}
                          onChange={(event) => update.mutate({ id: user.id, active: event.target.checked })}
                          className="size-4 accent-teal"
                        />
                        Active<span className="sr-only"> account for {user.name}</span>
                      </label>
                    ) : (
                      <Badge tone={user.active ? "ok" : "neutral"} label={user.active ? "Active" : "Inactive"} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </QueryView>
    </Card>
  );
}
