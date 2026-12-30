import { FileText, UploadCloud, X } from "lucide-react";
import { useState, type DragEvent } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils/cn";

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED = /\.(pdf|png|jpe?g)$/i;

interface Props {
  files: File[];
  onChange: (files: File[]) => void;
  error?: string;
}

export function FileDropzone({ files, onChange, error }: Props) {
  const [over, setOver] = useState(false);
  const [rejected, setRejected] = useState<string[]>([]);

  function add(list: FileList | null) {
    if (!list) return;
    const accepted: File[] = [];
    const problems: string[] = [];
    for (const file of Array.from(list)) {
      if (!ALLOWED.test(file.name)) problems.push(`${file.name}: only PDF, PNG and JPG files are accepted`);
      else if (file.size > MAX_BYTES) problems.push(`${file.name}: larger than 10 MB`);
      else if (!files.some((f) => f.name === file.name && f.size === file.size)) accepted.push(file);
    }
    setRejected(problems);
    onChange([...files, ...accepted]);
  }

  function drop(event: DragEvent) {
    event.preventDefault();
    setOver(false);
    add(event.dataTransfer.files);
  }

  return (
    <div className="space-y-2">
      <label
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
        className={cn(
          "flex cursor-pointer flex-col items-center gap-1 rounded-lg border-2 border-dashed border-line p-6 text-center",
          "focus-within:border-teal focus-within:outline-3 focus-within:outline-teal",
          over && "border-teal bg-teal-tint",
          error && "border-danger",
        )}
      >
        <UploadCloud aria-hidden className="size-8 text-teal" />
        <span className="text-sm font-semibold text-navy">Drop bills and records here, or choose files</span>
        <span className="text-xs text-muted">PDF, PNG or JPG, up to 10 MB each. Files never leave your browser.</span>
        <input
          type="file"
          multiple
          accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
          className="sr-only"
          onChange={(event) => {
            add(event.target.files);
            event.target.value = "";
          }}
        />
      </label>

      <div aria-live="polite" className="text-xs font-medium text-danger">
        {error && <p>{error}</p>}
        {rejected.map((message) => (
          <p key={message}>{message}</p>
        ))}
      </div>

      {files.length > 0 && (
        <ul aria-label="Attached files" className="divide-y divide-line rounded-md border border-line">
          {files.map((file) => (
            <li key={`${file.name}-${file.size}`} className="flex items-center gap-2 px-3 py-1.5 text-sm">
              <FileText aria-hidden className="size-4 shrink-0 text-muted" />
              <span className="min-w-0 flex-1 truncate">{file.name}</span>
              <span className="text-xs text-muted">{Math.max(1, Math.round(file.size / 1024))} KB</span>
              <Button
                size="sm"
                variant="ghost"
                aria-label={`Remove ${file.name}`}
                onClick={() => onChange(files.filter((f) => f !== file))}
              >
                <X aria-hidden className="size-3.5" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
