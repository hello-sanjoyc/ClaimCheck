import type { ButtonHTMLAttributes, Ref } from "react";
import { cn } from "@/lib/utils/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-teal text-white border-teal hover:bg-teal-dark",
  secondary: "bg-surface text-navy border-line hover:bg-offwhite",
  ghost: "bg-transparent text-navy border-transparent hover:bg-navy/5",
  danger: "bg-danger text-white border-danger hover:brightness-90",
};

export const buttonClass = (variant: Variant = "secondary", size: Size = "md") =>
  cn(
    "inline-flex items-center justify-center gap-1.5 rounded-md border font-medium whitespace-nowrap",
    "disabled:cursor-not-allowed disabled:opacity-50",
    size === "sm" ? "px-2.5 py-1 text-xs" : "px-3.5 py-2 text-sm",
    VARIANTS[variant],
  );

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  ref?: Ref<HTMLButtonElement>;
}

export function Button({ variant, size, className, type = "button", ...props }: Props) {
  return <button type={type} className={cn(buttonClass(variant, size), className)} {...props} />;
}
