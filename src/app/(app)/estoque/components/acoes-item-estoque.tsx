"use client";

import * as React from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { excluirItemEstoque } from "@/lib/acoes/financeiro";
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

/** Exclusao de item do catalogo, sempre com confirmacao explicita. */
export function AcoesItemEstoque({ id, nome }: { id: number; nome: string }) {
  const [aberto, setAberto] = React.useState(false);
  const [pending, iniciar] = React.useTransition();

  function executar() {
    iniciar(async () => {
      const resultado = await excluirItemEstoque(id);
      if (resultado.ok) {
        toast.success(resultado.mensagem ?? "Item removido do catálogo.");
      } else {
        toast.error(resultado.erro);
      }
      setAberto(false);
    });
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={() => setAberto(true)}
        aria-label={`Excluir item ${nome}`}
        title="Excluir item"
        className="tap-target text-danger hover:bg-danger-bg"
      >
        <Trash2 aria-hidden />
      </Button>

      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Excluir item do catálogo?</DialogTitle>
            <DialogDescription>
              O item será removido do catálogo e todo o histórico de movimentos vinculado a
              ele também será apagado. Esta ação não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <p className="text-sm text-fg-muted">
              Item: <span className="font-semibold text-fg">{nome}</span>
            </p>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button type="button" variant="danger" loading={pending} onClick={executar}>
              Excluir definitivamente
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
