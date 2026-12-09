"use client";

import * as React from "react";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Atendido } from "@/lib/consultas/pessoas";
import { FormularioAtendido, type OpcaoResponsavel } from "./formulario-atendido";

/** Dialog de cadastro/edicao de atendido usado nas listagens e no detalhe. */
export function DialogoAtendido({
  modo = "novo",
  atendido = null,
  responsaveis,
  rotuloBotao,
  onSucesso,
}: {
  modo?: "novo" | "editar";
  atendido?: Atendido | null;
  responsaveis: OpcaoResponsavel[];
  rotuloBotao?: string;
  onSucesso?: (mensagem: string) => void;
}) {
  const [aberto, setAberto] = React.useState(false);
  const [chave, setChave] = React.useState(0);

  const editar = modo === "editar";

  return (
    <Dialog
      open={aberto}
      onOpenChange={(estado) => {
        setAberto(estado);
        if (estado) setChave((valor) => valor + 1);
      }}
    >
      <DialogTrigger asChild>
        <Button variant={editar ? "secondary" : "primary"} size={editar ? "sm" : "md"}>
          {editar ? <Pencil className="size-4" /> : <Plus className="size-4" />}
          {rotuloBotao ?? (editar ? "Editar" : "Novo atendido")}
        </Button>
      </DialogTrigger>

      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>{editar ? "Editar cadastro do atendido" : "Novo atendido"}</DialogTitle>
          <DialogDescription>
            {editar
              ? "Atualize os dados administrativos do cadastro. O histórico de atendimentos é preservado."
              : "Preencha os dados de identificação e contato. O código do cadastro é gerado automaticamente."}
          </DialogDescription>
        </DialogHeader>

        <DialogBody>
          <FormularioAtendido
            key={chave}
            modo={modo}
            atendido={atendido}
            responsaveis={responsaveis}
            onSucesso={(mensagem) => {
              setAberto(false);
              onSucesso?.(mensagem);
            }}
          />
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
