import * as React from "react";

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
