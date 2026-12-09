import * as React from "react";
import { cn } from "@/lib/utils";

const variantes = {
  neutro: "bg-surface-muted text-fg-muted border-line",
  info: "bg-info-bg text-info border-info/20",
  sucesso: "bg-success-bg text-success border-success/20",
  atencao: "bg-warning-bg text-warning border-warning/20",
  perigo: "bg-danger-bg text-danger border-danger/20",
  marca: "bg-brand-50 text-brand-700 border-brand-200 dark:bg-brand-950/60 dark:text-brand-200 dark:border-brand-800",
  teal: "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-800",
  ambar: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800",
} as const;

export type VarianteBadge = keyof typeof variantes;

export function Badge({
  className,
  variante = "neutro",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { variante?: VarianteBadge }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        variantes[variante],
        className,
      )}
      {...props}
    />
  );
}

export function Dot({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: "ok" | "warn" | "bad" | "idle" }) {
  const tones = {
    ok: "bg-success",
    warn: "bg-amber-500",
    bad: "bg-danger",
    idle: "bg-ink-400",
  };
  return (
    <span
      aria-hidden
      className={cn("inline-block size-2 shrink-0 rounded-full", tones[props.tone ?? "idle"], className)}
      {...props}
    />
  );
}
