import * as React from "react";
import { cn } from "@/lib/utils";

/** Cabecalho padronizado das paginas internas. */
export function CabecalhoPagina({
  titulo,
  descricao,
  acoes,
  className,
}: {
  titulo: string;
  descricao?: string;
  acoes?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between",
        className,
      )}
    >
      <div className="min-w-0">
        <h1 className="text-balance text-2xl font-extrabold tracking-tight text-fg lg:text-[28px]">
          {titulo}
        </h1>
        {descricao && (
          <p className="mt-1.5 max-w-3xl text-pretty text-sm leading-relaxed text-fg-muted">
            {descricao}
          </p>
        )}
      </div>
      {acoes && <div className="flex shrink-0 flex-wrap items-center gap-2">{acoes}</div>}
    </header>
  );
}
