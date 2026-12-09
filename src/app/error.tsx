"use client";

import * as React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Fronteira de erro das rotas do App Router.
 *
 * Sem ela, qualquer excecao na renderizacao mostra a tela de erro padrao do
 * Next (em ingles, sem orientacao) e a equipe nao sabe o que aconteceu.
 */
export default function ErroDePagina({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    // O digest identifica o erro nos logs do servidor (Vercel/Hospedagem).
    console.error("[vinculo] erro ao renderizar a pagina:", error.digest ?? error.message);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-sm">
        <span className="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl bg-danger-bg text-danger">
          <AlertTriangle className="size-6" aria-hidden />
        </span>
        <h1 className="text-lg font-extrabold text-fg">Não foi possível carregar esta tela</h1>
        <p className="mt-2 text-sm leading-relaxed text-fg-muted">
          Ocorreu um erro inesperado. Seus dados não foram alterados. Tente novamente em instantes.
        </p>
        {error.digest && (
          <p className="mt-3 font-mono text-xs text-fg-subtle">
            Código do erro: {error.digest}
          </p>
        )}
        <Button onClick={reset} className="mt-6 w-full">
          <RotateCcw aria-hidden />
          Tentar novamente
        </Button>
      </div>
    </div>
  );
}
