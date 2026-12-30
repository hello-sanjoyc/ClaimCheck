import { CheckCircle2, FileQuestion, Hand, RotateCcw, XCircle } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import type { BillLine, ClaimDocument, Flag, FlagDecision } from "@/api/schema";
import { DecisionBadge, SeverityBadge } from "@/components/badges";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field, inputClass } from "@/components/ui/Field";
import { EmptyState } from "@/components/ui/States";
import { flagDecisionBodySchema } from "@/lib/schemas";
import { needsManualCheck } from "@/lib/utils/claimTotals";
import { cn } from "@/lib/utils/cn";
import { formatINR, formatPercent } from "@/lib/utils/format";
import { FLAG_TYPE_LABELS } from "@/lib/utils/labels";

export type NoteKind = Extract<FlagDecision, "dismissed" | "query_raised">;

interface Props {
  flags: Flag[];
  lines: BillLine[];
  documents: ClaimDocument[];
  selected: Flag | undefined;
  onSelect: (flagId: string) => void;
  noteKind: NoteKind | null;
  onNoteKind: (kind: NoteKind | null) => void;
  onDecide: (flagId: string, decision: FlagDecision, note?: string) => void;
  /** Why decisions are unavailable, or null when they are allowed. */
  lockedReason: string | null;
}

function NoteForm({
  kind,
  onCancel,
  onConfirm,
}: {
  kind: NoteKind;
  onCancel: () => void;
  onConfirm: (note: string) => void;
}) {
  const [note, setNote] = useState("");
  const [error, setError] = useState<string>();
  const dismissing = kind === "dismissed";

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = flagDecisionBodySchema.safeParse({ decision: kind, note });
    if (result.success) onConfirm(result.data.note ?? "");
    else setError(result.error.issues[0]?.message);
  }

  return (
    <form onSubmit={submit} className="space-y-2 rounded-md border border-line bg-offwhite p-2">
      <Field label={dismissing ? "Reason for dismissing (required)" : "Question for the hospital"} error={error}>
        {(control) => (
          <textarea
            {...control}
            autoFocus
            rows={3}
            maxLength={500}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") onCancel();
            }}
            className={inputClass}
          />
        )}
      </Field>
      <div className="flex gap-2">
        <Button type="submit" size="sm" variant="primary">
          {dismissing ? "Confirm dismiss" : "Send question"}
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export function FlagPanel(props: Props) {
  const { flags, selected, onSelect, noteKind, onNoteKind, onDecide, lockedReason } = props;
  const line = props.lines.find((l) => l.id === selected?.billLineId);
  const doc = props.documents.find((d) => d.id === selected?.documentId);
  const undecided = flags.filter((f) => f.decision === "pending").length;
  const currentRef = useRef<HTMLButtonElement>(null);

  function closeNote() {
    onNoteKind(null);
    currentRef.current?.focus({ preventScroll: true });
  }

  return (
    <Card
      title={`Flags (${flags.length})`}
      actions={<span className="text-xs text-muted">{undecided} undecided</span>}
      bodyClassName="p-0 xl:max-h-[calc(100vh-10rem)] xl:overflow-auto"
    >
      {flags.length === 0 && (
        <EmptyState title="No flags" message="The checks found nothing to question. You can submit this claim." />
      )}
      {selected && (
        <div className="lg:max-xl:grid lg:max-xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <ul aria-label="Flags" className="divide-y divide-line border-b border-line">
            {flags.map((flag, index) => (
              <li key={flag.id}>
                <button
                  type="button"
                  ref={flag.id === selected.id ? currentRef : undefined}
                  aria-current={flag.id === selected.id}
                  onClick={() => onSelect(flag.id)}
                  className={cn(
                    "w-full px-3 py-2 text-left",
                    flag.id === selected.id ? "border-l-4 border-teal bg-teal-tint" : "border-l-4 border-transparent",
                  )}
                >
                  <span className="flex items-center justify-between gap-2 text-sm font-semibold text-navy">
                    <span>
                      {index + 1}. {FLAG_TYPE_LABELS[flag.type]}
                    </span>
                    <span className="tabular-nums">{formatINR(flag.excessAmount)}</span>
                  </span>
                  <span className="mt-1 flex flex-wrap gap-1">
                    <SeverityBadge severity={flag.severity} />
                    <DecisionBadge decision={flag.decision} />
                    {needsManualCheck(flag) && <Badge tone="amber" icon={Hand} label="Needs manual check" />}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <div className="space-y-3 p-3">
            <h3 className="font-semibold text-navy">{FLAG_TYPE_LABELS[selected.type]}</h3>
            <p className="text-sm">{selected.explanation}</p>
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <dt className="text-xs text-muted">Confidence</dt>
                <dd className="font-semibold">
                  {formatPercent(selected.confidence)}
                  {needsManualCheck(selected) && <span className="block text-amber-ink">Needs manual check</span>}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Excess amount</dt>
                <dd className="font-semibold tabular-nums">{formatINR(selected.excessAmount)}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-muted">Bill line</dt>
                <dd>{line?.description}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-muted">
                  Evidence: {doc?.title}, page {selected.page}
                </dt>
                <dd className="border-l-2 border-amber pl-2 text-xs">{selected.evidenceText}</dd>
              </div>
            </dl>

            {selected.decision !== "pending" && (
              <div className="rounded-md border border-line p-2 text-sm">
                <p className="flex flex-wrap items-center gap-2">
                  <DecisionBadge decision={selected.decision} />
                  <span className="text-muted">by {selected.decidedBy}</span>
                  {selected.reversedOnAppeal && <Badge tone="danger" label="Reversed on appeal" />}
                </p>
                {selected.reviewerNote && <p className="mt-1">{selected.reviewerNote}</p>}
              </div>
            )}

            {lockedReason ? (
              <p className="text-sm text-muted">{lockedReason}</p>
            ) : noteKind ? (
              <NoteForm
                key={`${selected.id}-${noteKind}`}
                kind={noteKind}
                onCancel={closeNote}
                onConfirm={(note) => {
                  onDecide(selected.id, noteKind, note);
                  closeNote();
                }}
              />
            ) : (
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="primary"
                  aria-keyshortcuts="u"
                  aria-pressed={selected.decision === "upheld"}
                  onClick={() => onDecide(selected.id, "upheld")}
                >
                  <CheckCircle2 aria-hidden className="size-3.5" />
                  Uphold (U)
                </Button>
                <Button size="sm" aria-keyshortcuts="d" onClick={() => onNoteKind("dismissed")}>
                  <XCircle aria-hidden className="size-3.5" />
                  Dismiss (D)
                </Button>
                <Button size="sm" onClick={() => onNoteKind("query_raised")}>
                  <FileQuestion aria-hidden className="size-3.5" />
                  Ask hospital
                </Button>
                {selected.decision !== "pending" && (
                  <Button size="sm" variant="ghost" onClick={() => onDecide(selected.id, "pending")}>
                    <RotateCcw aria-hidden className="size-3.5" />
                    Undo
                  </Button>
                )}
              </div>
            )}
            <p className="text-xs text-muted">J and K move between flags.</p>
          </div>
        </div>
      )}
    </Card>
  );
}
