import * as React from "react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";

export type TomResumo = "marca" | "teal" | "ambar" | "perigo" | "neutro" | "sucesso";

const TONS: Record<TomResumo, string> = {
  marca: "bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300",
  teal: "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300",
  ambar: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
  perigo: "bg-danger-bg text-danger",
  neutro: "bg-surface-muted text-fg-muted",
  sucesso: "bg-success-bg text-success",
};

/** Cartao de indicador usado nos resumos das listagens do modulo. */
export function CartaoResumo({
  rotulo,
  valor,
  detalhe,
  icone: Icone,
  tom = "marca",
  className,
}: {
  rotulo: string;
  valor: React.ReactNode;
  detalhe?: string;
  icone?: React.ComponentType<{ className?: string }>;
  tom?: TomResumo;
  className?: string;
}) {
  return (
    <Card className={cn("overflow-hidden", className)}>
      <div className="flex items-start justify-between gap-3 p-5">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-fg-subtle">{rotulo}</p>
          <p className="mt-2 text-2xl font-extrabold tracking-tight text-fg tabular">{valor}</p>
          {detalhe && <p className="mt-1 text-xs text-fg-muted">{detalhe}</p>}
        </div>
        {Icone && (
          <span
            className={cn(
              "inline-flex size-11 shrink-0 items-center justify-center rounded-xl",
              TONS[tom],
            )}
          >
            <Icone className="size-5" />
          </span>
        )}
      </div>
    </Card>
  );
}
