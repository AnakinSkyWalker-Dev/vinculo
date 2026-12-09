"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { SidebarNav, BarraMobile, DrawerMobile } from "@/components/layout/sidebar";
import { TopBar } from "@/components/layout/topbar";
import type { Permissao } from "@/lib/rbac";

export function EstruturaApp({
  permissoes,
  usuario,
  children,
}: {
  permissoes: Permissao[];
  usuario: { nome: string; email: string; papelRotulo: string };
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [drawerAberto, setDrawerAberto] = React.useState(false);

  async function sair() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen bg-canvas">
      {/* Navegacao fixa (desktop) */}
      <aside className="hidden w-[264px] shrink-0 border-r border-line lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarNav
            permissoes={permissoes}
            nomeUsuario={usuario.nome}
            papelRotulo={usuario.papelRotulo}
            onSair={sair}
          />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <BarraMobile onAbrir={() => setDrawerAberto(true)} />

        <TopBar usuario={usuario} />

        <main id="conteudo-principal" className="flex-1 px-4 py-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-[1400px]">{children}</div>
        </main>
      </div>

      {/* Navegacao em drawer (mobile) */}
      <DrawerMobile aberto={drawerAberto} onFechar={() => setDrawerAberto(false)}>
        <SidebarNav
          permissoes={permissoes}
          nomeUsuario={usuario.nome}
          papelRotulo={usuario.papelRotulo}
          onSair={sair}
        />
      </DrawerMobile>
    </div>
  );
}
