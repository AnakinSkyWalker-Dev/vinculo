"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  HeartHandshake,
  Wallet,
  Package,
  MessageSquare,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Permissao } from "@/lib/rbac";
import { AvatarPessoa } from "@/components/comuns/badges";
import { MenuUsuario } from "./menu-usuario";
import type { SessaoUsuario } from "./tipos";

export interface ItemNav {
  href: string;
  label: string;
  icone: React.ComponentType<{ className?: string }>;
  permissao?: Permissao;
  grupo: string;
}

export const ITENS_NAV: ItemNav[] = [
  {
    href: "/painel",
    label: "Painel",
    icone: LayoutDashboard,
    permissao: "painel:ver",
    grupo: "Visão geral",
  },
  {
    href: "/atendidos",
    label: "Atendidos",
    icone: Users,
    permissao: "atendidos:ver",
    grupo: "Registros administrativos",
  },
  {
    href: "/atendimentos",
    label: "Atendimentos",
    icone: ShieldCheck,
    permissao: "atendimentos:ver",
    grupo: "Registros administrativos",
  },
  {
    href: "/documentos",
    label: "Documentos",
    icone: Sparkles,
    permissao: "documentos:ver",
    grupo: "Registros administrativos",
  },
  {
    href: "/doacoes",
    label: "Doações",
    icone: HeartHandshake,
    permissao: "doacoes:ver",
    grupo: "Doações e despesas",
  },
  {
    href: "/despesas",
    label: "Despesas",
    icone: Wallet,
    permissao: "despesas:ver",
    grupo: "Doações e despesas",
  },
  {
    href: "/estoque",
    label: "Estoque",
    icone: Package,
    permissao: "estoque:ver",
    grupo: "Doações e despesas",
  },
  {
    href: "/agenda",
    label: "Agenda",
    icone: CalendarDays,
    permissao: "agenda:ver",
    grupo: "Comunicação e agenda",
  },
  {
    href: "/comunicacao",
    label: "Comunicação",
    icone: MessageSquare,
    permissao: "comunicacao:ver",
    grupo: "Comunicação e agenda",
  },
  {
    href: "/indicadores",
    label: "Indicadores",
    icone: BarChart3,
    permissao: "indicadores:ver",
    grupo: "Visão geral",
  },
  {
    href: "/configuracoes",
    label: "Configurações",
    icone: Settings,
    permissao: "configuracoes:gerenciar",
    grupo: "Administração",
  },
];

export function Marca({ compacta = false }: { compacta?: boolean }) {
  return (
    <Link
      href="/painel"
      aria-label="Vínculo — ir para o painel"
      className={cn("flex items-center gap-3", compacta ? "px-3 py-2" : "px-5 py-5")}
    >
      <span
        className={cn(
          "brand-gradient flex shrink-0 items-center justify-center rounded-xl shadow-sm",
          compacta ? "size-8" : "size-10",
        )}
      >
        <svg viewBox="0 0 512 512" className={compacta ? "size-6" : "size-7"} aria-hidden>
          <path
            d="M136 366 C 118 268, 186 194, 256 194"
            fill="none"
            stroke="#fff"
            strokeWidth="46"
            strokeLinecap="round"
          />
          <path
            d="M376 366 C 394 268, 326 194, 256 194"
            fill="none"
            stroke="#5EEAD4"
            strokeWidth="46"
            strokeLinecap="round"
          />
          <circle cx="256" cy="172" r="44" fill="#fff" />
          <circle cx="256" cy="172" r="26" fill="#4A38D8" />
        </svg>
      </span>
      {/* Na versao compacta o nome continua visivel: a barra mobile e o
         primeiro contato do usuario com o sistema. */}
      <span className="min-w-0">
        <span className="block truncate text-[15px] font-extrabold tracking-tight text-fg">
          Vínculo
        </span>
        {!compacta && (
          <span className="block truncate text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">
            APAE Manoel Ribas
          </span>
        )}
      </span>
    </Link>
  );
}

function ItensAgrupados({ permissoes }: { permissoes: Permissao[] }) {
  const pathname = usePathname();
  const permitidos = ITENS_NAV.filter(
    (item) => !item.permissao || permissoes.includes(item.permissao),
  );

  const grupos = permitidos.reduce<Record<string, ItemNav[]>>((acc, item) => {
    (acc[item.grupo] ??= []).push(item);
    return acc;
  }, {});

  return (
    <nav aria-label="Navegação principal" className="flex-1 space-y-6 overflow-y-auto px-3 pb-4">
      {Object.entries(grupos).map(([grupo, itens]) => (
        <div key={grupo}>
          <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-fg-subtle">
            {grupo}
          </p>
          <ul className="space-y-0.5">
            {itens.map((item) => {
              const ativo =
                pathname === item.href ||
                (item.href !== "/painel" && pathname.startsWith(item.href));
              const Icone = item.icone;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={ativo ? "page" : undefined}
                    className={cn(
                      "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      ativo
                        ? "bg-brand-50 text-brand-700 dark:bg-brand-950/70 dark:text-brand-200"
                        : "text-fg-muted hover:bg-surface-muted hover:text-fg",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-7 shrink-0 items-center justify-center rounded-md transition-colors",
                        ativo
                          ? "bg-brand-600 text-white shadow-sm"
                          : "text-fg-subtle group-hover:text-fg",
                      )}
                    >
                      <Icone className="size-4" />
                    </span>
                    <span className="truncate">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function SidebarNav({
  permissoes,
  nomeUsuario,
  papelRotulo,
  onSair,
}: {
  permissoes: Permissao[];
  nomeUsuario: string;
  papelRotulo: string;
  onSair: () => void;
}) {
  return (
    <div className="flex h-full flex-col bg-surface">
      <div className="border-b border-line">
        <Marca />
      </div>

      <ItensAgrupados permissoes={permissoes} />

      <div className="border-t border-line p-3">
        <div className="flex items-center gap-3 rounded-xl bg-surface-muted p-3">
          <AvatarPessoa nome={nomeUsuario} variante="marca" />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-fg">{nomeUsuario}</span>
            <span className="block truncate text-xs text-fg-muted">{papelRotulo}</span>
          </span>
          <button
            type="button"
            onClick={onSair}
            className="ml-auto flex size-9 shrink-0 items-center justify-center rounded-lg text-fg-muted transition-colors hover:bg-danger-bg hover:text-danger"
            aria-label="Sair da conta"
            title="Sair"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Barra superior do celular: navegacao, marca e perfil.
 *
 * Fica presa ao topo da tela para que o perfil esteja sempre ao alcance, e
 * o cartao de acoes abre por baixo da marca, longe das bordas do visor.
 */
export function BarraMobile({
  onAbrir,
  usuario,
}: {
  onAbrir: () => void;
  usuario: SessaoUsuario;
}) {
  return (
    <div className="sticky top-0 z-40 flex items-center gap-2 border-b border-line bg-surface px-3 pb-2 pt-[calc(0.5rem+var(--safe-top))] lg:hidden">
      <button
        type="button"
        onClick={onAbrir}
        className="flex size-10 shrink-0 items-center justify-center rounded-lg text-fg-muted transition-colors hover:bg-surface-muted hover:text-fg"
        aria-label="Abrir menu de navegação"
      >
        <Menu className="size-5" />
      </button>
      <Marca compacta />
      <div className="ml-auto shrink-0">
        <MenuUsuario usuario={usuario} variante="compacto" />
      </div>
    </div>
  );
}

export function DrawerMobile({
  aberto,
  onFechar,
  children,
}: {
  aberto: boolean;
  onFechar: () => void;
  children: React.ReactNode;
}) {
  React.useEffect(() => {
    if (!aberto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFechar();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [aberto, onFechar]);

  if (!aberto) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <button
        type="button"
        aria-label="Fechar menu"
        onClick={onFechar}
        className="absolute inset-0 h-full w-full cursor-default bg-ink-950/50"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Menu de navegação"
        className="absolute inset-y-0 left-0 w-[280px] max-w-[85vw] bg-surface shadow-xl pb-[var(--safe-bottom)]"
      >
        <div className="flex justify-end border-b border-line px-3 pb-3 pt-[calc(0.75rem+var(--safe-top))]">
          <button
            type="button"
            onClick={onFechar}
            className="flex size-10 items-center justify-center rounded-lg text-fg-muted transition-colors hover:bg-surface-muted hover:text-fg"
            aria-label="Fechar menu"
          >
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
      <style>{`@keyframes slide-in{from{transform:translateX(-100%)}to{transform:translateX(0)}}`}</style>
    </div>
  );
}
