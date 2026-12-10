"use client";

import { useRouter } from "next/navigation";

/**
 * Saida da conta.
 *
 * Centraliza o logout, a limpeza do cache do service worker e o
 * redirecionamento: o menu do usuario e o rodape da navegacao lateral
 * precisam do mesmo comportamento.
 */
export function useSairDaConta(): () => Promise<void> {
  const router = useRouter();

  return async function sair() {
    await fetch("/api/auth/logout", { method: "POST" });
    // Limpa o cache do service worker: nenhuma tela do sistema fica
    // disponivel no aparelho depois do logout.
    navigator.serviceWorker?.controller?.postMessage({ type: "limpar-cache" });
    router.push("/login");
    router.refresh();
  };
}
