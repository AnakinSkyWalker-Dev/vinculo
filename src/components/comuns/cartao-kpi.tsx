import * as React from "react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";

export type TomKpi = "marca" | "teal" | "ambar" | "perigo" | "neutro" | "sucesso";

const TONS: Record<TomKpi, string> = {
  marca: "bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300",
  teal: "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300",
  ambar: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
  perigo: "bg-danger-bg text-danger",
  neutro: "bg-surface-muted text-fg-muted",
  sucesso: "bg-success-bg text-success",
};

/**
 * Cartao de indicador.
 *
 * Antes cada modulo tinha o seu: `CartaoKpi`, `CartaoResumo` e
 * `CartaoIndicador` repetiam o mesmo mapa de cores e o mesmo markup. Aqui
 * existe um cartao so, com as tres variacoes que as telas usavam:
 * faixa de variacao (painel), conteudo extra (rodape) e numero em destaque.
 */
export function CartaoKpi({
  rotulo,
  valor,
  detalhe,
  icone: Icone,
  tom = "marca",
  variacao,
  tamanho = "md",
  className,
  children,
}: {
  rotulo: string;
  valor: React.ReactNode;
  detalhe?: string;
  icone?: React.ComponentType<{ className?: string }>;
  tom?: TomKpi;
  /** Faixa verde/vermelha de comparacao com a linha de base. */
  variacao?: { valor: number; positivo: boolean; sufixo?: string } | null;
  /** "lg" usa numero maior — usado nas telas de indicador. */
  tamanho?: "md" | "lg";
  className?: string;
  /** Conteudo do rodape do cartao. */
  children?: React.ReactNode;
}) {
  return (
    <Card className={cn("overflow-hidden", className)}>
      <div className="flex items-start justify-between gap-3 p-5">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-fg-subtle">{rotulo}</p>
          <p
            className={cn(
              "mt-2 font-extrabold tracking-tight text-fg tabular",
              tamanho === "lg" ? "text-3xl" : "text-2xl",
            )}
          >
            {valor}
          </p>
          {/* `line-clamp` em vez de `truncate`: o nowrap do truncate vira a
              largura minima do cartao e estica a grade no celular. */}
          {detalhe && <p className="mt-1 line-clamp-2 text-xs text-fg-muted">{detalhe}</p>}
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

      {variacao ? (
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
      ) : (
        children
      )}
    </Card>
  );
}
