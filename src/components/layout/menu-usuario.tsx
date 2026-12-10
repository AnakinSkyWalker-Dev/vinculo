"use client";

import * as React from "react";
import Link from "next/link";
import { Check, KeyRound, LogOut, Monitor } from "lucide-react";
import { AvatarPessoa } from "@/components/comuns/badges";
import { cn } from "@/lib/utils";
import { aplicarTema, useTema } from "./preferencias-visuais";
import { useSairDaConta } from "./sair-conta";
import type { SessaoUsuario } from "./tipos";

/**
 * Menu do usuario: avatar e cartao de acoes.
 *
 * No celular ele fica no topo, ao lado da marca; no desktop, no cabecalho.
 * O mesmo componente serve aos dois lugares — o cartao e sempre ancorado pela
 * direita e limitado pela largura da tela, para nunca sair do visor.
 */
export function MenuUsuario({
  usuario,
  variante = "completo",
}: {
  usuario: SessaoUsuario;
  /** "compacto" mostra apenas o avatar (celular); "completo" mostra o nome. */
  variante?: "compacto" | "completo";
}) {
  const [aberto, setAberto] = React.useState(false);
  const refMenu = React.useRef<HTMLDivElement>(null);
  const tema = useTema();
  const sair = useSairDaConta();
  const compacto = variante === "compacto";

  React.useEffect(() => {
    function onClickFora(event: MouseEvent) {
      if (refMenu.current && !refMenu.current.contains(event.target as Node)) {
        setAberto(false);
      }
    }
    document.addEventListener("mousedown", onClickFora);
    return () => document.removeEventListener("mousedown", onClickFora);
  }, []);

  return (
    <div className="relative" ref={refMenu}>
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        className={cn(
          "flex items-center gap-2 rounded-lg border border-line bg-surface px-2 py-1.5 text-fg transition-colors hover:bg-surface-muted",
          compacto && "size-10 justify-center border-transparent bg-transparent p-0",
        )}
        aria-label="Menu do usuário"
        aria-expanded={aberto}
        aria-haspopup="menu"
      >
        <AvatarPessoa nome={usuario.nome} variante="marca" className="size-8" />
        {!compacto && (
          <span className="hidden max-w-[160px] truncate text-sm font-semibold sm:block">
            {usuario.nome}
          </span>
        )}
      </button>

      {aberto && (
        <div
          role="menu"
          aria-label="Menu do usuário"
          className="absolute right-0 top-12 w-[min(15rem,calc(100vw-1.5rem))] rounded-xl border border-line bg-surface p-2 shadow-lg"
        >
          <div className="border-b border-line px-3 pb-3 pt-2">
            <p className="truncate text-sm font-bold text-fg">{usuario.nome}</p>
            <p className="truncate text-xs text-fg-muted">{usuario.email}</p>
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2 py-1 text-xs font-semibold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
              <Check className="size-3.5" />
              {usuario.papelRotulo}
            </p>
          </div>
          <Link
            href="/conta"
            role="menuitem"
            className="mt-1 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-fg-muted transition-colors hover:bg-surface-muted hover:text-fg"
            onClick={() => setAberto(false)}
          >
            <KeyRound className="size-4" />
            Minha conta
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={() => aplicarTema(tema === "claro" ? "escuro" : "claro")}
            className="mt-1 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-fg-muted transition-colors hover:bg-surface-muted hover:text-fg"
          >
            <Monitor className="size-4" />
            Alternar tema
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={sair}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-danger transition-colors hover:bg-danger-bg"
          >
            <LogOut className="size-4" />
            Sair da conta
          </button>
        </div>
      )}
    </div>
  );
}
