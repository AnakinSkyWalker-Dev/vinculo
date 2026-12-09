import * as React from "react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";

export type TomKpi = "marca" | "teal" | "ambar" | "perigo" | "neutro";

const TONS: Record<TomKpi, string> = {
  marca: "bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300",
  teal: "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300",
  ambar: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
  perigo: "bg-danger-bg text-danger",
  neutro: "bg-surface-muted text-fg-muted",
};

/** Cartao de indicador com icone, valor, rotulo e variacao opcional. */
export function CartaoKpi({
  rotulo,
  valor,
  detalhe,
  icone: Icone,
  tom = "marca",
  variacao,
  className,
}: {
  rotulo: string;
  valor: React.ReactNode;
  detalhe?: string;
  icone?: React.ComponentType<{ className?: string }>;
  tom?: TomKpi;
  variacao?: { valor: number; positivo: boolean; sufixo?: string } | null;
  className?: string;
}) {
  return (
    <Card className={cn("overflow-hidden", className)}>
      <div className="flex items-start justify-between gap-3 p-5">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-fg-subtle">{rotulo}</p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-fg tabular">{valor}</p>
          {detalhe && <p className="mt-1 truncate text-xs text-fg-muted">{detalhe}</p>}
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
      {variacao && (
        <div
          className={cn(
            "flex items-center gap-1.5 border-t px-5 py-2.5 text-xs font-semibold",
            variacao.positivo
              ? "border-success/20 bg-success-bg text-success"
              : "border-danger/20 bg-danger-bg text-danger",
          )}
        >
          {variacao.valor > 0 ? "+" : ""}
          {variacao.valor}
          {variacao.sufixo ?? ""} vs. linha de base
        </div>
      )}
    </Card>
  );
}

/** Faixa de atalho de acao rapida no painel. */
export function AcaoRapida({
  href,
  icone: Icone,
  titulo,
  descricao,
}: {
  href: string;
  icone: React.ComponentType<{ className?: string }>;
  titulo: string;
  descricao: string;
}) {
  return (
    <a
      href={href}
      className="group flex items-center gap-3 rounded-xl border border-line bg-surface p-4 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
    >
      <span className="brand-gradient inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-white shadow-sm transition-transform group-hover:scale-105">
        <Icone className="size-4" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-bold text-fg">{titulo}</span>
        <span className="block truncate text-xs text-fg-muted">{descricao}</span>
      </span>
    </a>
  );
}
