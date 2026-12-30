import { AlertTriangle, Inbox, RotateCw } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "./Button";

export function EmptyState({ title, message, action }: { title: string; message?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      <Inbox aria-hidden className="size-8 text-muted" />
      <p className="font-semibold text-navy">{title}</p>
      {message && <p className="max-w-md text-sm text-muted">{message}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      <AlertTriangle aria-hidden className="size-8 text-danger" />
      <p className="font-semibold text-navy">Could not load this data</p>
      <p className="max-w-md text-sm text-muted">{message}</p>
      <Button onClick={onRetry}>
        <RotateCw aria-hidden className="size-4" />
        Retry
      </Button>
    </div>
  );
}
