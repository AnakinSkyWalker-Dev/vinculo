"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { gerarBackup } from "@/lib/acoes/administracao";

export function BotaoBackup() {
  const [gerando, setGerando] = React.useState(false);

  async function executar() {
    setGerando(true);
    try {
      const resultado = await gerarBackup();
      if (resultado.ok) {
        toast.success(resultado.mensagem ?? "Backup gerado com sucesso.");
      } else {
        toast.error(resultado.erro);
      }
    } catch {
      toast.error("Não foi possível gerar o backup.");
    } finally {
      setGerando(false);
    }
  }

  return (
    <Button variant="secondary" onClick={executar} loading={gerando}>
      {!gerando && <BackupIcon />}
      Gerar copia de seguranca
    </Button>
  );
}

function BackupIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-4">
      <path
        d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
