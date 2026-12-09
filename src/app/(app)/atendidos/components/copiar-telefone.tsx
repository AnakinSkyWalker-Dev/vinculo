"use client";

import * as React from "react";
import { useTransition } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Copia o telefone do responsavel para a area de transferencia. */
export function CopiarTelefone({ telefone }: { telefone: string }) {
  const [copiado, setCopiado] = React.useState(false);
  const [indisponivel, setIndisponivel] = React.useState(false);
  const [pendente, iniciar] = useTransition();

  function copiar() {
    iniciar(async () => {
      try {
        await navigator.clipboard.writeText(telefone);
        setCopiado(true);
        setIndisponivel(false);
        window.setTimeout(() => setCopiado(false), 2500);
      } catch {
        setIndisponivel(true);
      }
    });
  }

  return (
    <span className="inline-flex items-center gap-1">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={copiar}
        loading={pendente}
        aria-label={`Copiar telefone ${telefone}`}
        title="Copiar telefone"
      >
        {copiado ? <Check className="size-4 text-success" /> : <Copy className="size-4" />}
      </Button>
      <span role="status" className="sr-only">
        {copiado ? "Telefone copiado para a área de transferência" : ""}
        {indisponivel ? "Não foi possível copiar o telefone automaticamente" : ""}
      </span>
      {indisponivel && (
        <span className="text-xs text-danger">Copie manualmente o número exibido.</span>
      )}
    </span>
  );
}
