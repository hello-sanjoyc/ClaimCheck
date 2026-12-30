import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

interface Props {
  title?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}

export function Card({ title, actions, children, className, bodyClassName }: Props) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={title ? headingId : undefined}
      className={cn("rounded-lg border border-line bg-surface", className)}
    >
      {title && (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
          <h2 id={headingId} className="text-sm font-semibold text-navy">
            {title}
          </h2>
          {actions}
        </header>
      )}
      <div className={bodyClassName ?? "p-4"}>{children}</div>
    </section>
  );
}
