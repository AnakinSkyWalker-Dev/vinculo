"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Check, KeyRound, LogOut, Monitor, Moon, Sun, Type } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SessaoUsuario {
  nome: string;
  email: string;
  papelRotulo: string;
}

type Tema = "claro" | "escuro";
type Escala = "normal" | "lg" | "xl";

/**
 * Preferencias visuais persistidas em localStorage.
 *
 * O valor vive fora do React (localStorage) e a leitura usa useSyncExternalStore,
 * que evita setState dentro de effect e ainda reage a mudancas feitas em
 * outra aba do navegador.
 */
const CHAVE_TEMA = "vinculo-tema";
const CHAVE_ESCALA = "vinculo-escala";

const ouvintes = new Set<() => void>();

function assinar(callback: () => void): () => void {
  ouvintes.add(callback);
  const aoMudar = (evento: StorageEvent) => {
    if (evento.key === CHAVE_TEMA || evento.key === CHAVE_ESCALA) callback();
  };
  window.addEventListener("storage", aoMudar);
  return () => {
    ouvintes.delete(callback);
    window.removeEventListener("storage", aoMudar);
  };
}

function notificar(): void {
  for (const callback of ouvintes) callback();
}

function lerTema(): Tema {
  if (typeof window === "undefined") return "claro";
  return localStorage.getItem(CHAVE_TEMA) === "escuro" ? "escuro" : "claro";
}

function lerEscala(): Escala {
  if (typeof window === "undefined") return "normal";
  const valor = localStorage.getItem(CHAVE_ESCALA);
  return valor === "lg" || valor === "xl" ? valor : "normal";
}

export function TopBar({ usuario }: { usuario: SessaoUsuario }) {
  const router = useRouter();
  const tema = React.useSyncExternalStore(assinar, lerTema, () => "claro" as Tema);
  const escala = React.useSyncExternalStore(assinar, lerEscala, () => "normal" as Escala);
  const [menuAberto, setMenuAberto] = React.useState(false);
  const [avisosAberto, setAvisosAberto] = React.useState(false);
  const refMenu = React.useRef<HTMLDivElement>(null);

  function aplicarTema(novo: Tema) {
    localStorage.setItem(CHAVE_TEMA, novo);
    document.documentElement.dataset.theme = novo;
    notificar();
  }

  function aplicarEscala(nova: Escala) {
    localStorage.setItem(CHAVE_ESCALA, nova);
    document.documentElement.dataset.scale = nova;
    notificar();
  }

  async function sair() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  React.useEffect(() => {
    function onClickFora(event: MouseEvent) {
      if (refMenu.current && !refMenu.current.contains(event.target as Node)) {
        setMenuAberto(false);
      }
    }
    document.addEventListener("mousedown", onClickFora);
    return () => document.removeEventListener("mousedown", onClickFora);
  }, []);

  const iniciais = usuario.nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  return (
    // O topo acompanha a area segura: quando o cabecalho gruda no topo da
    // tela, ele para abaixo do recorte da camera do celular.
    <header className="glass sticky top-[var(--safe-top)] z-40 flex flex-wrap items-center gap-2 border-b border-line px-4 pb-3 pt-3 lg:gap-3 lg:px-8">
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
          <div className="absolute right-0 top-12 w-72 rounded-xl border border-line bg-surface p-4 shadow-lg">
            <p className="text-sm font-bold text-fg">Notificações</p>
            <p className="mt-1 text-xs leading-relaxed text-fg-muted">
              Avisos de comunicação e pendências aparecem aqui.
            </p>
          </div>
        )}
      </div>

      <div className="relative" ref={refMenu}>
        <button
          type="button"
          onClick={() => setMenuAberto((v) => !v)}
          className="flex items-center gap-2 rounded-lg border border-line bg-surface px-2 py-1.5 text-fg transition-colors hover:bg-surface-muted"
          aria-label="Menu do usuário"
          aria-expanded={menuAberto}
          aria-haspopup="menu"
        >
          <span className="brand-gradient flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white">
            {iniciais}
          </span>
          <span className="hidden max-w-[160px] truncate text-sm font-semibold sm:block">
            {usuario.nome}
          </span>
        </button>

        {menuAberto && (
          <div
            role="menu"
            aria-label="Menu do usuário"
            className="absolute right-0 top-12 w-60 rounded-xl border border-line bg-surface p-2 shadow-lg"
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
              onClick={() => setMenuAberto(false)}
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
    </header>
  );
}
