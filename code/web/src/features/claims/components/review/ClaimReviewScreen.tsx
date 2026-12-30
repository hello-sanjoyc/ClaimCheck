"use client";

import { ArrowLeft, Send } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useUser } from "@/app/AuthContext";
import type { ClaimDetail, FlagDecision } from "@/api/schema";
import { Button, buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { QueryView } from "@/components/ui/QueryView";
import { LoadingBlock, Skeleton } from "@/components/ui/Skeleton";
import { isOpenForDecisions } from "@/lib/utils/claimTotals";
import { can } from "@/lib/utils/permissions";
import { useClaim, useFlagDecision, useSubmitClaim } from "../../hooks/useClaim";
import { useReviewShortcuts } from "../../hooks/useReviewShortcuts";
import { useRunPipeline } from "../../hooks/useRunPipeline";
import { PipelineProgress } from "../PipelineProgress";
import { BillLinesPanel } from "./BillLinesPanel";
import { ClaimHeader } from "./ClaimHeader";
import { DocumentViewer, type Position } from "./DocumentViewer";
import { FlagPanel, type NoteKind } from "./FlagPanel";
import { SubmitDialog } from "./SubmitDialog";

function ProcessingClaim({ detail }: { detail: ClaimDetail }) {
  const user = useUser();
  const pipeline = useRunPipeline();
  return (
    <Card title="This claim has not been checked yet">
      <div className="max-w-xl space-y-4">
        <PipelineProgress stage={detail.claim.pipelineStage} running={pipeline.isPending} />
        {can(user.role, "claim:upload") ? (
          <Button variant="primary" disabled={pipeline.isPending} onClick={() => pipeline.mutate(detail.claim)}>
            {pipeline.isPending ? "Running checks…" : "Run checks"}
          </Button>
        ) : (
          <p className="text-sm text-muted">A reviewer needs to run the checks.</p>
        )}
      </div>
    </Card>
  );
}

function Review({ detail }: { detail: ClaimDetail }) {
  const { claim, flags, billLines, documents } = detail;
  const user = useUser();
  const { decide, saving } = useFlagDecision(claim.id);
  const submit = useSubmitClaim(claim.id);

  const [selectedId, setSelectedId] = useState<string>();
  const [note, setNote] = useState<{ flagId: string; kind: NoteKind } | null>(null);
  const [browsed, setBrowsed] = useState<Position | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [openedAt] = useState(() => Date.now());

  const selected = flags.find((f) => f.id === selectedId) ?? flags[0];
  const noteKind = note && note.flagId === selected?.id ? note.kind : null;
  // Follows the selected flag's evidence until the user browses elsewhere.
  const position = browsed ?? {
    documentId: selected?.documentId ?? documents[0]?.id ?? "",
    page: selected?.page ?? 1,
  };

  const lockedReason = !can(user.role, "claim:decide")
    ? "Your role can view this claim but cannot decide flags."
    : !isOpenForDecisions(claim.status)
      ? "This claim has been submitted, so its decisions are locked."
      : null;

  function select(flagId: string) {
    setSelectedId(flagId);
    setBrowsed(null);
    setNote(null);
  }

  function step(offset: number) {
    if (!selected) return;
    const next = flags[(flags.indexOf(selected) + offset + flags.length) % flags.length];
    if (next) select(next.id);
  }

  function onDecide(flagId: string, decision: FlagDecision, text?: string) {
    setNote(null);
    decide({ flagId, decision, note: text || undefined });
  }

  useReviewShortcuts({
    next: () => step(1),
    previous: () => step(-1),
    uphold: () => {
      if (selected && !lockedReason) onDecide(selected.id, "upheld");
    },
    dismiss: () => {
      if (selected && !lockedReason) setNote({ flagId: selected.id, kind: "dismissed" });
    },
  });

  const canSubmit = can(user.role, "claim:decide") && isOpenForDecisions(claim.status);

  return (
    <>
      <ClaimHeader
        detail={detail}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canSubmit && claim.pendingFlagCount > 0 && (
              <span className="text-sm text-muted">
                {claim.pendingFlagCount} {claim.pendingFlagCount === 1 ? "flag needs" : "flags need"} a decision
              </span>
            )}
            <Link href="/claims" className={buttonClass("secondary")}>
              <ArrowLeft aria-hidden className="size-4" />
              Queue
            </Link>
            {canSubmit && (
              <Button variant="primary" disabled={claim.pendingFlagCount > 0 || saving} onClick={() => setConfirming(true)}>
                <Send aria-hidden className="size-4" />
                Submit review
              </Button>
            )}
          </div>
        }
      />

      <div className="grid items-start gap-4 lg:grid-cols-2 xl:grid-cols-[minmax(0,11fr)_minmax(0,10fr)_minmax(17rem,8fr)]">
        <div className="min-w-0 lg:col-span-2 xl:order-3 xl:col-span-1">
          <FlagPanel
            flags={flags}
            lines={billLines}
            documents={documents}
            selected={selected}
            onSelect={select}
            noteKind={noteKind}
            onNoteKind={(kind) => setNote(kind && selected ? { flagId: selected.id, kind } : null)}
            onDecide={onDecide}
            lockedReason={lockedReason}
          />
        </div>
        <div className="min-w-0 xl:order-1">
          <BillLinesPanel lines={billLines} flags={flags} selectedLineId={selected?.billLineId} onSelectFlag={select} />
        </div>
        <div className="min-w-0 xl:order-2">
          <DocumentViewer documents={documents} position={position} onPosition={setBrowsed} selected={selected} />
        </div>
      </div>

      {confirming && (
        <SubmitDialog
          detail={detail}
          busy={submit.isPending}
          onClose={() => setConfirming(false)}
          onConfirm={() =>
            submit.mutate(Math.round((Date.now() - openedAt) / 1000), { onSettled: () => setConfirming(false) })
          }
        />
      )}
    </>
  );
}

export function ClaimReviewScreen({ claimId }: { claimId: string }) {
  const query = useClaim(claimId);
  return (
    <QueryView
      query={query}
      loading={
        <div className="space-y-4">
          <Skeleton className="h-44 w-full" />
          <LoadingBlock rows={8} label="Loading claim" />
        </div>
      }
    >
      {(detail) =>
        detail.claim.status === "uploaded" || detail.claim.status === "processing" ? (
          <>
            <ClaimHeader detail={detail} actions={null} />
            <ProcessingClaim detail={detail} />
          </>
        ) : (
          // Keyed so selection and notes reset when moving to another claim.
          <Review key={detail.claim.id} detail={detail} />
        )
      }
    </QueryView>
  );
}
