"use client";

import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DialogoFormulario } from "@/components/ui/dialogo-formulario";
import { atualizarAtendido, salvarAtendido } from "@/lib/acoes/pessoas";
import type { Atendido } from "@/lib/consultas/pessoas";
import { prepararFormulario } from "@/lib/formularios";
import { CamposAtendido, type OpcaoResponsavel } from "./formulario-atendido";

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
  const editar = modo === "editar";

  return (
    <DialogoFormulario
      trigger={
        <Button variant={editar ? "secondary" : "primary"} size={editar ? "sm" : "md"}>
          {editar ? <Pencil className="size-4" /> : <Plus className="size-4" />}
          {rotuloBotao ?? (editar ? "Editar" : "Novo atendido")}
        </Button>
      }
      tamanho="lg"
      titulo={editar ? "Editar cadastro do atendido" : "Novo atendido"}
      descricao={
        editar
          ? "Atualize os dados administrativos do cadastro. O histórico de atendimentos é preservado."
          : "Preencha os dados de identificação e contato. O código do cadastro é gerado automaticamente."
      }
      acao={async (estado, formData) => {
        const dados = prepararFormulario(formData);
        if (editar && atendido) return atualizarAtendido(atendido.id, estado, dados);
        return salvarAtendido(estado, dados);
      }}
      rotuloEnviar={editar ? "Salvar alterações" : "Cadastrar atendido"}
      mensagemSucesso="Cadastro salvo."
      aoConcluir={(mensagem) => onSucesso?.(mensagem)}
    >
      {({ erroDoCampo }) => (
        <CamposAtendido
          atendido={atendido}
          responsaveis={responsaveis}
          erroDoCampo={erroDoCampo}
        />
      )}
    </DialogoFormulario>
  );
}
