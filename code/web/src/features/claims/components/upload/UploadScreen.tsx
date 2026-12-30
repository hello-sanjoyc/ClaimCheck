"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileCheck2 } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent, type HTMLInputTypeAttribute } from "react";
import { api } from "@/api/endpoints";
import { ApiError } from "@/api/interceptors";
import type { ClaimSummary, CreateClaimBody } from "@/api/schema";
import { Button, buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field, inputClass } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { ErrorState } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { hospitalKeys } from "@/features/hospitals/queryKeys";
import { claimFormSchema, conditionSchema } from "@/lib/schemas";
import { CONDITION_LABELS } from "@/lib/utils/labels";
import { invalidateClaimViews } from "../../hooks/invalidate";
import { useRunPipeline } from "../../hooks/useRunPipeline";
import { PipelineProgress } from "../PipelineProgress";
import { FileDropzone } from "./FileDropzone";

const EMPTY = {
  patientName: "",
  age: "",
  sex: "F",
  policyNumber: "DEMO-POL-",
  hospitalId: "",
  condition: "dengue",
  admissionDate: "",
  dischargeDate: "",
  claimedAmount: "",
};

type Values = typeof EMPTY;
type Errors = Partial<Record<keyof Values | "files", string>>;

export function UploadScreen() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const hospitals = useQuery({ queryKey: hospitalKeys.list(), queryFn: api.hospitals });

  const [values, setValues] = useState<Values>(EMPTY);
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const [claim, setClaim] = useState<ClaimSummary | null>(null);
  const pipeline = useRunPipeline(setClaim);

  const create = useMutation({
    mutationFn: (body: CreateClaimBody) => api.createClaim(body),
    onSuccess: (created) => {
      setClaim(created);
      pipeline.mutate(created);
      void invalidateClaimViews(queryClient);
    },
    onError: (error) => {
      const fieldErrors = error instanceof ApiError ? error.fieldErrors : {};
      setErrors(
        Object.fromEntries(Object.entries(fieldErrors).map(([path, message]) => [path.replace("details.", ""), message])),
      );
      toast(`Upload failed: ${error.message}`, "error");
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = claimFormSchema.safeParse(values);
    const next: Errors = {};
    if (!result.success) {
      for (const issue of result.error.issues) next[issue.path[0] as keyof Values] ??= issue.message;
    }
    if (files.length === 0) next.files = "Attach at least one file";
    setErrors(next);
    if (result.success && files.length > 0) {
      create.mutate({ details: result.data, fileNames: files.map((f) => f.name) });
    } else {
      const form = event.currentTarget;
      requestAnimationFrame(() => form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
    }
  }

  const set = (key: keyof Values) => (event: { target: { value: string } }) =>
    setValues((current) => ({ ...current, [key]: event.target.value }));

  const input = (key: keyof Values, label: string, type: HTMLInputTypeAttribute = "text", hint?: string) => (
    <Field label={label} error={errors[key]} hint={hint}>
      {(control) => (
        <input {...control} type={type} value={values[key]} onChange={set(key)} className={inputClass} />
      )}
    </Field>
  );

  const choose = (key: keyof Values, label: string, options: [string, string][]) => (
    <Field label={label} error={errors[key]}>
      {(control) => (
        <select {...control} value={values[key]} onChange={set(key)} className={inputClass}>
          {options.map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
      )}
    </Field>
  );

  function startAgain() {
    setClaim(null);
    setValues(EMPTY);
    setFiles([]);
    setErrors({});
    create.reset();
    pipeline.reset();
  }

  if (claim) {
    const ready = claim.pipelineStage === "ready";
    return (
      <>
        <PageHeader title="Upload claim" />
        <Card title={`${claim.id} · ${claim.patient.maskedName}`} className="max-w-2xl">
          <div className="space-y-4">
            <PipelineProgress stage={claim.pipelineStage} running={pipeline.isPending} />
            <p role="status" className="text-sm">
              {ready
                ? `Checks finished with ${claim.flagCount} ${claim.flagCount === 1 ? "flag" : "flags"}. The claim is ready for review.`
                : pipeline.isError
                  ? "Processing stopped before it finished."
                  : "Processing the claim. You can leave this screen; processing continues."}
            </p>
            <div className="flex flex-wrap gap-2">
              {ready && (
                <Link href={`/claims/${claim.id}`} className={buttonClass("primary")}>
                  <FileCheck2 aria-hidden className="size-4" />
                  Open claim review
                </Link>
              )}
              {pipeline.isError && (
                <Button variant="primary" onClick={() => pipeline.mutate(claim)}>
                  Retry checks
                </Button>
              )}
              {(ready || pipeline.isError) && <Button onClick={startAgain}>Upload another claim</Button>}
            </div>
          </div>
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Upload claim" description="Attach the bill and records, then enter the claim details." />
      <form noValidate onSubmit={submit} className="grid items-start gap-4 lg:grid-cols-2">
        <Card title="Files">
          <FileDropzone files={files} onChange={setFiles} error={errors.files} />
        </Card>

        <Card title="Claim details">
          {hospitals.isError ? (
            <ErrorState message={hospitals.error.message} onRetry={() => void hospitals.refetch()} />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {input("patientName", "Patient name", "text", "Use a fictional name. It is stored masked.")}
              {input("policyNumber", "Policy number", "text", "Format: DEMO-POL-123456")}
              {input("age", "Age", "number")}
              {choose("sex", "Sex", [
                ["F", "Female"],
                ["M", "Male"],
                ["O", "Other"],
              ])}
              {choose("hospitalId", "Hospital", [
                ["", hospitals.isPending ? "Loading hospitals…" : "Choose a hospital"],
                ...(hospitals.data ?? []).map((h): [string, string] => [h.id, h.name]),
              ])}
              {choose(
                "condition",
                "Condition",
                conditionSchema.options.map((c) => [c, CONDITION_LABELS[c]]),
              )}
              {input("admissionDate", "Admission date", "date")}
              {input("dischargeDate", "Discharge date", "date")}
              {input("claimedAmount", "Claimed amount (₹)", "number", "Between ₹50,000 and ₹20,00,000")}
              <div className="flex items-end justify-end sm:col-span-2">
                <Button type="submit" variant="primary" disabled={create.isPending}>
                  {create.isPending ? "Uploading…" : "Upload and check"}
                </Button>
              </div>
            </div>
          )}
        </Card>
      </form>
    </>
  );
}
