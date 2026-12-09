"use client";

import * as React from "react";
import { toast } from "sonner";
import { Ban, Check, Trash2 } from "lucide-react";
import { atualizarStatusDoacao, excluirDoacao } from "@/lib/acoes/financeiro";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Acao = "confirmar" | "anular" | "excluir";

const CONFIRMACOES: Record<Acao, { titulo: string; descricao: string; confirmar: string }> = {
  confirmar: {
    titulo: "Confirmar doação?",
    descricao:
      "A doação passa a contar como confirmada nos totais e na prestação de contas do período.",
    confirmar: "Confirmar doação",
  },
  anular: {
    titulo: "Anular doação?",
    descricao:
      "A doação será marcada como anulada e deixará de entrar nos totais. O registro permanece no histórico.",
    confirmar: "Anular doação",
  },
  excluir: {
    titulo: "Excluir doação?",
    descricao:
      "O registro será removido definitivamente do banco de dados. Esta ação não pode ser desfeita.",
    confirmar: "Excluir definitivamente",
  },
};

/** Acoes de linha da tabela de doacoes, sempre com confirmacao. */
export function AcoesDoacao({
  id,
  status,
  nomeDoador,
}: {
  id: number;
  status: string;
  nomeDoador: string;
}) {
  const [acao, setAcao] = React.useState<Acao | null>(null);
  const [pending, iniciar] = React.useTransition();

  function executar() {
    if (!acao) return;
    iniciar(async () => {
      const resultado =
        acao === "excluir"
          ? await excluirDoacao(id)
          : await atualizarStatusDoacao(id, acao === "confirmar" ? "confirmada" : "anulada");

      if (resultado.ok) {
        toast.success(resultado.mensagem ?? "Doação atualizada.");
      } else {
        toast.error(resultado.erro);
      }
      setAcao(null);
    });
  }

  const confirmacao = acao ? CONFIRMACOES[acao] : null;

  return (
    <div className="flex items-center justify-end gap-1">
      {status === "registrada" && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => setAcao("confirmar")}
          aria-label={`Confirmar doação de ${nomeDoador}`}
          title="Confirmar doação"
          className="tap-target text-success hover:bg-success-bg"
        >
          <Check aria-hidden />
        </Button>
      )}

      {status !== "anulada" && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => setAcao("anular")}
          aria-label={`Anular doação de ${nomeDoador}`}
          title="Anular doação"
          className="tap-target text-warning hover:bg-warning-bg"
        >
          <Ban aria-hidden />
        </Button>
      )}

      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={() => setAcao("excluir")}
        aria-label={`Excluir doação de ${nomeDoador}`}
        title="Excluir doação"
        className="tap-target text-danger hover:bg-danger-bg"
      >
        <Trash2 aria-hidden />
      </Button>

      <Dialog open={acao !== null} onOpenChange={(aberto) => !aberto && setAcao(null)}>
        <DialogContent size="sm">
          {confirmacao && (
            <>
              <DialogHeader>
                <DialogTitle>{confirmacao.titulo}</DialogTitle>
                <DialogDescription>{confirmacao.descricao}</DialogDescription>
              </DialogHeader>
              <DialogBody>
                <p className="text-sm text-fg-muted">
                  Doação: <span className="font-semibold text-fg">{nomeDoador}</span>
                </p>
              </DialogBody>
              <DialogFooter>
                <Button type="button" variant="secondary" onClick={() => setAcao(null)}>
                  Cancelar
                </Button>
                <Button
                  type="button"
                  variant={acao === "excluir" ? "danger" : "primary"}
                  loading={pending}
                  onClick={executar}
                >
                  {confirmacao.confirmar}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
