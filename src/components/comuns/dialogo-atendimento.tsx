"use client";

import { useRouter } from "next/navigation";
import { ClipboardPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DialogoFormulario } from "@/components/ui/dialogo-formulario";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { salvarAtendimento } from "@/lib/acoes/pessoas";
import { SEQUENCIAS } from "@/lib/validacao";
import { rotuloStatusAtendimentoExibido, rotuloTipoAtendimentoExibido } from "./rotulos";

export interface OpcaoAtendido {
  id: number;
  nome: string;
  codigo: string;
}

/** Dialog de registro de atendimento (usado na ficha e na listagem geral). */
export function DialogoAtendimento({
  atendidos,
  atendidoId = null,
  dataPadrao,
  rotuloBotao = "Registrar atendimento",
  onSucesso,
}: {
  atendidos: OpcaoAtendido[];
  atendidoId?: number | null;
  dataPadrao: string;
  rotuloBotao?: string;
  onSucesso?: (mensagem: string) => void;
}) {
  const router = useRouter();

  return (
    <DialogoFormulario
      trigger={
        <Button variant="primary">
          <ClipboardPlus className="size-4" /> {rotuloBotao}
        </Button>
      }
      tamanho="lg"
      titulo="Registrar atendimento"
      descricao="Registre o atendimento realizado ou agendado. O histórico fica vinculado à ficha do atendido."
      acao={salvarAtendimento}
      rotuloEnviar="Salvar atendimento"
      mensagemSucesso="Atendimento registrado."
      aoConcluir={(mensagem) => {
        router.refresh();
        onSucesso?.(mensagem);
      }}
    >
      {({ erroDoCampo }) => (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Atendido" htmlFor="atendido_id" error={erroDoCampo("atendido_id")} required>
            <Select
              id="atendido_id"
              name="atendido_id"
              defaultValue={atendidoId ? String(atendidoId) : ""}
              aria-invalid={Boolean(erroDoCampo("atendido_id"))}
              aria-describedby={erroDoCampo("atendido_id") ? "atendido_id-erro" : undefined}
              required
            >
              <option value="">Selecione o atendido</option>
              {atendidos.map((atendido) => (
                <option key={atendido.id} value={atendido.id}>
                  {atendido.nome} ({atendido.codigo})
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Tipo de atendimento" htmlFor="tipo" error={erroDoCampo("tipo")} required>
            <Select id="tipo" name="tipo" defaultValue="pedagogico" required>
              {SEQUENCIAS.tipoAtendimento.map((valor) => (
                <option key={valor} value={valor}>
                  {rotuloTipoAtendimentoExibido(valor)}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Data" htmlFor="data" error={erroDoCampo("data")} required>
            <Input
              id="data"
              name="data"
              type="date"
              defaultValue={dataPadrao}
              aria-invalid={Boolean(erroDoCampo("data"))}
              aria-describedby={erroDoCampo("data") ? "data-erro" : undefined}
              required
            />
          </Field>

          <Field label="Situação" htmlFor="status" error={erroDoCampo("status")}>
            <Select id="status" name="status" defaultValue="agendado">
              {SEQUENCIAS.statusAtendimento.map((valor) => (
                <option key={valor} value={valor}>
                  {rotuloStatusAtendimentoExibido(valor)}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Hora de início" htmlFor="hora_inicio" error={erroDoCampo("hora_inicio")}>
            <Input id="hora_inicio" name="hora_inicio" type="time" defaultValue="" />
          </Field>

          <Field label="Hora de término" htmlFor="hora_fim" error={erroDoCampo("hora_fim")}>
            <Input id="hora_fim" name="hora_fim" type="time" defaultValue="" />
          </Field>

          <Field label="Local" htmlFor="local" error={erroDoCampo("local")}>
            <Input id="local" name="local" defaultValue="" placeholder="Ex.: Sala 2 — APAE" />
          </Field>

          <Field label="Descrição" htmlFor="descricao" error={erroDoCampo("descricao")}>
            <Textarea
              id="descricao"
              name="descricao"
              defaultValue=""
              placeholder="Resumo do atendimento realizado"
            />
          </Field>

          <Field label="Observações" htmlFor="observacoes" error={erroDoCampo("observacoes")}>
            <Textarea
              id="observacoes"
              name="observacoes"
              defaultValue=""
              placeholder="Informações internas da equipe"
            />
          </Field>
        </div>
      )}
    </DialogoFormulario>
  );
}
