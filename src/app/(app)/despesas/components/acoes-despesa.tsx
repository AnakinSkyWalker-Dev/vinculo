"use client";

import * as React from "react";
import { toast } from "sonner";
import { Ban, CheckCircle2, Trash2 } from "lucide-react";
import { atualizarStatusDespesa, excluirDespesa } from "@/lib/acoes/financeiro";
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

type Acao = "pagar" | "anular" | "excluir";

const CONFIRMACOES: Record<Acao, { titulo: string; descricao: string; confirmar: string }> = {
  pagar: {
    titulo: "Marcar despesa como paga?",
    descricao:
      "A despesa será registrada como quitada e passa a constar no demonstrativo de pagamentos do período.",
    confirmar: "Marcar como paga",
  },
  anular: {
    titulo: "Anular despesa?",
    descricao:
      "A despesa será marcada como anulada e deixará de entrar nos totais e no saldo. O registro permanece no histórico.",
    confirmar: "Anular despesa",
  },
  excluir: {
    titulo: "Excluir despesa?",
    descricao:
      "O registro será removido definitivamente do banco de dados. Esta ação não pode ser desfeita.",
    confirmar: "Excluir definitivamente",
  },
};

/** Acoes de linha da tabela de despesas, sempre com confirmacao. */
export function AcoesDespesa({
  id,
  status,
  descricao,
}: {
  id: number;
  status: string;
  descricao: string;
}) {
  const [acao, setAcao] = React.useState<Acao | null>(null);
  const [pending, iniciar] = React.useTransition();

  function executar() {
    if (!acao) return;
    iniciar(async () => {
      const resultado =
        acao === "excluir"
          ? await excluirDespesa(id)
          : await atualizarStatusDespesa(id, acao === "pagar" ? "paga" : "anulada");

      if (resultado.ok) {
        toast.success(resultado.mensagem ?? "Despesa atualizada.");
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
          onClick={() => setAcao("pagar")}
          aria-label={`Marcar despesa ${descricao} como paga`}
          title="Marcar como paga"
          className="tap-target text-success hover:bg-success-bg"
        >
          <CheckCircle2 aria-hidden />
        </Button>
      )}

      {status !== "anulada" && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => setAcao("anular")}
          aria-label={`Anular despesa ${descricao}`}
          title="Anular despesa"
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
        aria-label={`Excluir despesa ${descricao}`}
        title="Excluir despesa"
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
                  Despesa: <span className="font-semibold text-fg">{descricao}</span>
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
