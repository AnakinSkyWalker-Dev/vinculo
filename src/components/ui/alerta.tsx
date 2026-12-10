"use client";

import { cn } from "@/lib/utils";

/**
 * Mensagem de erro de formulario.
 *
 * Antes cada tela reescrevia o mesmo bloco de alerta. Aqui o visual e o mesmo
 * em todo o sistema: borda e fundo na cor de perigo, texto em negrito.
 */
export function AlertaErro({
  erro,
  className,
}: {
  erro?: string | null;
  className?: string;
}) {
  if (!erro) return null;
  return (
    <p
      role="alert"
      className={cn(
        "rounded-lg border border-danger/30 bg-danger-bg px-3.5 py-2.5 text-sm font-medium text-danger",
        className,
      )}
    >
      {erro}
    </p>
  );
}
