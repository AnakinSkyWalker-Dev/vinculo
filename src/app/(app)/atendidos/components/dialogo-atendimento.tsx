"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { salvarAtendimento } from "@/lib/acoes/pessoas";
import { SEQUENCIAS, type ResultadoAcao } from "@/lib/validacao";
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
  const [aberto, setAberto] = React.useState(false);
  const [chave, setChave] = React.useState(0);

  const [estado, formAction, pending] = useActionState<ResultadoAcao, FormData>(
    async (estadoAtual, formData) => salvarAtendimento(estadoAtual, formData),
    { ok: false, erro: "" },
  );

  const avisou = React.useRef(false);
  React.useEffect(() => {
    if (!estado.ok) {
      avisou.current = false;
      return;
    }
    if (avisou.current) return;
    avisou.current = true;
    setAberto(false);
    router.refresh();
    onSucesso?.(estado.mensagem ?? "Atendimento registrado.");
  }, [estado, onSucesso, router]);

  const erro = React.useCallback(
    (campo: string): string | undefined => (estado.ok ? undefined : estado.campos?.[campo]),
    [estado],
  );

  return (
    <Dialog
      open={aberto}
      onOpenChange={(novoEstado) => {
        setAberto(novoEstado);
        if (novoEstado) setChave((valor) => valor + 1);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="primary">
          <ClipboardPlus className="size-4" /> {rotuloBotao}
        </Button>
      </DialogTrigger>

      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>Registrar atendimento</DialogTitle>
          <DialogDescription>
            Registre o atendimento realizado ou agendado. O histórico fica vinculado à ficha do
            atendido.
          </DialogDescription>
        </DialogHeader>

        <DialogBody>
          <form key={chave} action={formAction} className="space-y-5" noValidate>
            {estado.ok && estado.mensagem && (
              <p
                role="status"
                className="rounded-lg bg-success-bg px-3 py-2 text-sm font-semibold text-success"
              >
                {estado.mensagem}
              </p>
            )}
            {!estado.ok && estado.erro && (
              <p
                role="alert"
                className="rounded-lg bg-danger-bg px-3 py-2 text-sm font-semibold text-danger"
              >
                {estado.erro}
              </p>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Atendido" htmlFor="atendido_id" error={erro("atendido_id")} required>
                <Select
                  id="atendido_id"
                  name="atendido_id"
                  defaultValue={atendidoId ? String(atendidoId) : ""}
                  aria-invalid={Boolean(erro("atendido_id"))}
                  aria-describedby={erro("atendido_id") ? "atendido_id-erro" : undefined}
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

              <Field label="Tipo de atendimento" htmlFor="tipo" error={erro("tipo")} required>
                <Select id="tipo" name="tipo" defaultValue="pedagogico" required>
                  {SEQUENCIAS.tipoAtendimento.map((valor) => (
                    <option key={valor} value={valor}>
                      {rotuloTipoAtendimentoExibido(valor)}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Data" htmlFor="data" error={erro("data")} required>
                <Input
                  id="data"
                  name="data"
                  type="date"
                  defaultValue={dataPadrao}
                  aria-invalid={Boolean(erro("data"))}
                  aria-describedby={erro("data") ? "data-erro" : undefined}
                  required
                />
              </Field>

              <Field label="Situação" htmlFor="status" error={erro("status")}>
                <Select id="status" name="status" defaultValue="agendado">
                  {SEQUENCIAS.statusAtendimento.map((valor) => (
                    <option key={valor} value={valor}>
                      {rotuloStatusAtendimentoExibido(valor)}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Hora de início" htmlFor="hora_inicio" error={erro("hora_inicio")}>
                <Input id="hora_inicio" name="hora_inicio" type="time" defaultValue="" />
              </Field>

              <Field label="Hora de término" htmlFor="hora_fim" error={erro("hora_fim")}>
                <Input id="hora_fim" name="hora_fim" type="time" defaultValue="" />
              </Field>

              <Field label="Local" htmlFor="local" error={erro("local")}>
                <Input id="local" name="local" defaultValue="" placeholder="Ex.: Sala 2 — APAE" />
              </Field>

              <Field label="Descrição" htmlFor="descricao" error={erro("descricao")}>
                <Textarea
                  id="descricao"
                  name="descricao"
                  defaultValue=""
                  placeholder="Resumo do atendimento realizado"
                />
              </Field>

              <Field label="Observações" htmlFor="observacoes" error={erro("observacoes")}>
                <Textarea
                  id="observacoes"
                  name="observacoes"
                  defaultValue=""
                  placeholder="Informações internas da equipe"
                />
              </Field>
            </div>

            <DialogFooter>
              <Button type="submit" loading={pending}>
                Salvar atendimento
              </Button>
            </DialogFooter>
          </form>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
