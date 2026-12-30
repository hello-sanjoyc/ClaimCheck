import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useAuth, useUser } from "@/app/AuthContext";
import { api } from "@/api/endpoints";
import type { ProfileBody } from "@/api/schema";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field, inputClass } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { auditKeys } from "@/features/audit/queryKeys";
import { profileBodySchema } from "@/lib/schemas";
import { ROLE_LABELS } from "@/lib/utils/labels";
import { userKeys } from "../queryKeys";

export function ProfileCard() {
  const user = useUser();
  const { updateUser } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [values, setValues] = useState({ name: user.name, email: user.email });
  const [errors, setErrors] = useState<Partial<Record<keyof ProfileBody, string>>>({});

  const save = useMutation({
    mutationFn: (body: ProfileBody) => api.updateProfile(body),
    onSuccess: (updated) => {
      updateUser(updated);
      toast("Profile saved");
    },
    onError: (error) => toast(error.message, "error"),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: auditKeys.all });
      return queryClient.invalidateQueries({ queryKey: userKeys.all });
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = profileBodySchema.safeParse(values);
    if (!result.success) {
      setErrors(Object.fromEntries(result.error.issues.map((issue) => [issue.path[0], issue.message])));
      return;
    }
    setErrors({});
    save.mutate(result.data);
  }

  return (
    <Card title="Your profile">
      <form noValidate onSubmit={submit} className="space-y-3">
        {(["name", "email"] as const).map((key) => (
          <Field key={key} label={key === "name" ? "Name" : "Email"} error={errors[key]}>
            {(control) => (
              <input
                {...control}
                type={key === "email" ? "email" : "text"}
                value={values[key]}
                onChange={(event) => setValues({ ...values, [key]: event.target.value })}
                className={inputClass}
              />
            )}
          </Field>
        ))}
        <p className="text-sm text-muted">Role: {ROLE_LABELS[user.role]}</p>
        <Button type="submit" variant="primary" disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Save profile"}
        </Button>
      </form>
    </Card>
  );
}
