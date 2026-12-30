import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, type KeyboardEvent } from "react";
import type { ClaimDocument, Flag } from "@/api/schema";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils/cn";
import { DOCUMENT_LABELS } from "@/lib/utils/labels";

export interface Position {
  documentId: string;
  page: number;
}

interface Props {
  documents: ClaimDocument[];
  position: Position;
  onPosition: (position: Position) => void;
  selected: Flag | undefined;
}

function PageText({ text, highlight }: { text: string; highlight: string | null }) {
  const markRef = useRef<HTMLElement>(null);
  // Scrolls the document panel only: scrollIntoView would also move the page away from the flags.
  useEffect(() => {
    const mark = markRef.current;
    const panel = mark?.closest<HTMLElement>("[role=tabpanel]");
    if (!mark || !panel) return;
    const top = mark.getBoundingClientRect().top - panel.getBoundingClientRect().top;
    if (top < 0 || top + mark.offsetHeight > panel.clientHeight) panel.scrollTop += top - panel.clientHeight / 2;
  }, [highlight]);

  const at = highlight ? text.indexOf(highlight) : -1;
  if (!highlight || at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark ref={markRef} className="rounded bg-amber/45 font-semibold text-ink ring-1 ring-amber">
        <span className="sr-only">Evidence: </span>
        {highlight}
      </mark>
      {text.slice(at + highlight.length)}
    </>
  );
}

export function DocumentViewer({ documents, position, onPosition, selected }: Props) {
  const current = documents.find((d) => d.id === position.documentId) ?? documents[0];
  if (!current) return null;
  const page = current.pages.find((p) => p.number === position.page) ?? current.pages[0]!;
  const highlight =
    selected && selected.documentId === current.id && selected.page === page.number ? selected.evidenceText : null;

  function onTabKey(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const index = documents.findIndex((d) => d.id === current!.id);
    const next = documents[(index + step + documents.length) % documents.length]!;
    onPosition({ documentId: next.id, page: 1 });
    document.getElementById(`tab-${next.id}`)?.focus();
  }

  return (
    <Card title="Documents" bodyClassName="p-0">
      <div role="tablist" aria-label="Claim documents" onKeyDown={onTabKey} className="flex flex-wrap gap-1 px-2 pt-2">
        {documents.map((doc) => {
          const active = doc.id === current.id;
          return (
            <button
              key={doc.id}
              id={`tab-${doc.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls="document-panel"
              tabIndex={active ? 0 : -1}
              onClick={() => onPosition({ documentId: doc.id, page: 1 })}
              className={cn(
                "rounded-t-md border-b-2 px-2.5 py-1.5 text-xs font-semibold",
                active ? "border-teal text-teal-dark" : "border-transparent text-muted hover:text-navy",
              )}
            >
              {DOCUMENT_LABELS[doc.type]}
            </button>
          );
        })}
      </div>

      <div
        id="document-panel"
        role="tabpanel"
        aria-labelledby={`tab-${current.id}`}
        tabIndex={0}
        className="max-h-112 overflow-auto border-y border-line bg-offwhite p-3 xl:max-h-[calc(100vh-17rem)]"
      >
        <pre className="rounded border border-line bg-surface p-4 font-mono text-xs leading-6 wrap-break-word whitespace-pre-wrap">
          <PageText text={page.text} highlight={highlight} />
        </pre>
      </div>

      <div className="flex items-center justify-between px-3 py-2 text-sm">
        <Button
          size="sm"
          disabled={page.number <= 1}
          onClick={() => onPosition({ documentId: current.id, page: page.number - 1 })}
        >
          <ChevronLeft aria-hidden className="size-4" />
          Previous page
        </Button>
        <span aria-live="polite">
          Page {page.number} of {current.pages.length}
        </span>
        <Button
          size="sm"
          disabled={page.number >= current.pages.length}
          onClick={() => onPosition({ documentId: current.id, page: page.number + 1 })}
        >
          Next page
          <ChevronRight aria-hidden className="size-4" />
        </Button>
      </div>
    </Card>
  );
}
