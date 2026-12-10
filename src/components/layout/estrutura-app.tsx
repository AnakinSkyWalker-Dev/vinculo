"use client";

import * as React from "react";
import { TriangleAlert } from "lucide-react";
import { SidebarNav, BarraMobile, DrawerMobile } from "@/components/layout/sidebar";
import { TopBar } from "@/components/layout/topbar";
import { useSairDaConta } from "@/components/layout/sair-conta";
import type { SessaoUsuario } from "@/components/layout/tipos";
import type { Permissao } from "@/lib/rbac";

export function EstruturaApp({
  permissoes,
  usuario,
  ambienteEfemero = false,
  children,
}: {
  permissoes: Permissao[];
  usuario: SessaoUsuario;
  /** Banco em armazenamento temporario: os dados nao sobrevivem a um deploy. */
  ambienteEfemero?: boolean;
  children: React.ReactNode;
}) {
  const [drawerAberto, setDrawerAberto] = React.useState(false);
  const sair = useSairDaConta();

  // O mesmo menu serve a coluna fixa do desktop e ao drawer do celular.
  const navegacao = (
    <SidebarNav
      permissoes={permissoes}
      nomeUsuario={usuario.nome}
      papelRotulo={usuario.papelRotulo}
      onSair={sair}
    />
  );

  return (
    <div className="flex min-h-screen bg-canvas">
      {/* Navegacao fixa (desktop) */}
      <aside className="hidden w-[264px] shrink-0 border-r border-line lg:block">
        <div className="sticky top-0 h-screen">{navegacao}</div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <BarraMobile onAbrir={() => setDrawerAberto(true)} usuario={usuario} />

        <TopBar usuario={usuario} />

        {ambienteEfemero && (
          <div
            role="status"
            className="flex items-start gap-2 bg-warning-bg px-4 py-2.5 border-b border-warning/30 text-warning text-sm lg:px-8"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <p className="leading-relaxed">
              <strong className="font-semibold">Ambiente temporário.</strong> Os dados ficam apenas
              na memória do servidor e são apagados a cada novo deploy. Para uso real, execute o
              Vínculo na máquina da instituição ou aponte{" "}
              <code className="font-mono text-xs">VINCULO_DB_PATH</code> para um disco persistente.
            </p>
          </div>
        )}

        <main id="conteudo-principal" className="flex-1 px-4 py-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-[1400px]">{children}</div>
        </main>
      </div>

      {/* Navegacao em drawer (mobile) */}
      <DrawerMobile aberto={drawerAberto} onFechar={() => setDrawerAberto(false)}>
        {navegacao}
      </DrawerMobile>
    </div>
  );
}
