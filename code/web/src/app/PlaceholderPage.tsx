import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";

/** Shown for screens that do not exist or that the current role cannot open. */
export function PlaceholderPage({ title, message }: { title: string; message: string }) {
  return (
    <div className="mx-auto max-w-md space-y-3 py-16 text-center">
      <h1 className="text-xl font-bold text-navy">{title}</h1>
      <p className="text-sm text-muted">{message}</p>
      <Link href="/" className={buttonClass("primary")}>
        Go to dashboard
      </Link>
    </div>
  );
}
