"use client";

import * as React from "react";
import { Bell, Moon, Sun, Type } from "lucide-react";
import { cn } from "@/lib/utils";
import { aplicarEscala, aplicarTema, useEscala, useTema } from "./preferencias-visuais";
import { MenuUsuario } from "./menu-usuario";
import type { SessaoUsuario } from "./tipos";

export function TopBar({ usuario }: { usuario: SessaoUsuario }) {
  const tema = useTema();
  const escala = useEscala();
  const [avisosAberto, setAvisosAberto] = React.useState(false);

  return (
    // No desktop o topo gruda no topo da tela; no celular quem gruda e a barra
    // de navegacao (logo + perfil), e esta linha rola junto com o conteudo.
    <header className="glass z-30 flex flex-wrap items-center gap-2 border-b border-line px-4 pb-3 pt-3 lg:sticky lg:top-0 lg:z-40 lg:gap-3 lg:px-8">
      <div className="mr-auto min-w-0">
        <p className="truncate text-sm font-bold text-fg">{usuario.papelRotulo}</p>
        <p className="truncate text-xs text-fg-muted">{usuario.email}</p>
      </div>

      {/* Acessibilidade: preferencias visuais persistentes.
          No celular o grupo e compacto para caber em uma linha; a funcao
          continua visivel e nao existe em outro lugar do sistema. */}
      <div
        role="group"
        aria-label="Escala de texto"
        className="flex items-center gap-0.5 rounded-lg border border-line bg-surface p-0.5 sm:gap-1 sm:p-1"
      >
        <button
          type="button"
          onClick={() => aplicarEscala("normal")}
          className={cn(
            "inline-flex size-7 items-center justify-center rounded-md text-[11px] font-semibold transition-colors sm:h-auto sm:w-auto sm:px-2 sm:py-1 sm:text-xs",
            escala === "normal" ? "bg-surface text-brand-700 shadow-xs" : "text-fg-subtle hover:text-fg",
          )}
          aria-pressed={escala === "normal"}
          aria-label="Texto normal"
        >
          A
        </button>
        <button
          type="button"
          onClick={() => aplicarEscala("lg")}
          className={cn(
            "inline-flex size-7 items-center justify-center rounded-md text-xs font-semibold transition-colors sm:h-auto sm:w-auto sm:px-2 sm:py-1 sm:text-sm",
            escala === "lg" ? "bg-surface text-brand-700 shadow-xs" : "text-fg-subtle hover:text-fg",
          )}
          aria-pressed={escala === "lg"}
          aria-label="Ampliar texto"
        >
          A+
        </button>
        <button
          type="button"
          onClick={() => aplicarEscala("xl")}
          className={cn(
            "inline-flex size-7 items-center justify-center rounded-md transition-colors sm:h-auto sm:w-auto sm:px-2 sm:py-1",
            escala === "xl" ? "bg-surface text-brand-700 shadow-xs" : "text-fg-subtle hover:text-fg",
          )}
          aria-pressed={escala === "xl"}
          aria-label="Ampliar texto mais"
        >
          <Type className="size-3.5 sm:size-4" />
        </button>
      </div>

      {/* O tema tambem fica no menu do usuario: no celular o botao fica
         escondido para o cabecalho caber em uma unica linha. */}
      <button
        type="button"
        onClick={() => aplicarTema(tema === "claro" ? "escuro" : "claro")}
        className="hidden size-10 items-center justify-center rounded-lg text-fg-muted transition-colors hover:bg-surface-muted hover:text-fg sm:flex"
        aria-label={tema === "claro" ? "Ativar tema escuro" : "Ativar tema claro"}
      >
        {tema === "claro" ? <Moon className="size-5" /> : <Sun className="size-5" />}
      </button>

      <div className="relative">
        <button
          type="button"
          onClick={() => setAvisosAberto((v) => !v)}
          className="flex size-10 items-center justify-center rounded-lg text-fg-muted transition-colors hover:bg-surface-muted hover:text-fg"
          aria-label="Notificações"
          aria-expanded={avisosAberto}
        >
          <Bell className="size-5" />
          <span className="absolute right-2 top-2 size-2 rounded-full bg-brand-600" />
        </button>
        {avisosAberto && (
          <div className="absolute right-0 top-12 w-[min(18rem,calc(100vw-2rem))] rounded-xl border border-line bg-surface p-4 shadow-lg">
            <p className="text-sm font-bold text-fg">Notificações</p>
            <p className="mt-1 text-xs leading-relaxed text-fg-muted">
              Avisos de comunicação e pendências aparecem aqui.
            </p>
          </div>
        )}
      </div>

      {/* No celular o perfil fica na barra de navegacao, junto da marca:
          ali o cartao de acoes tem espaço para caber na tela. */}
      <div className="hidden lg:block">
        <MenuUsuario usuario={usuario} />
      </div>
    </header>
  );
}
