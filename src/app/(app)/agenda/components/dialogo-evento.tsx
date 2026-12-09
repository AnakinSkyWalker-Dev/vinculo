"use client";

import * as React from "react";
import { toast } from "sonner";
import { CalendarPlus } from "lucide-react";
import { salvarEvento } from "@/lib/acoes/comunicacao";
import { rotuloTipoEvento, SEQUENCIAS_COM, type ResultadoAcao } from "@/lib/validacao";
import { Button } from "@/components/ui/button";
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
import { Field, Input, Select, Textarea } from "@/components/ui/input";

const ESTADO_INICIAL = { ok: false, erro: "" } as ResultadoAcao;

export function DialogoNovoEvento({
  dataPadrao,
  atendidos,
}: {
  dataPadrao: string;
  atendidos: { id: number; nome: string }[];
}) {
  const [aberto, setAberto] = React.useState(false);
  const [atendidoId, setAtendidoId] = React.useState("");

  const acaoSalvar = React.useCallback(
    async (estadoAnterior: ResultadoAcao, formData: FormData): Promise<ResultadoAcao> => {
      const resultado = await salvarEvento(estadoAnterior, formData);
      if (resultado.ok) {
        toast.success(resultado.mensagem ?? "Evento agendado.");
        setAberto(false);
      }
      return resultado;
    },
    [],
  );

  const [estado, formAction, pending] = React.useActionState(acaoSalvar, ESTADO_INICIAL);

  const erros = !estado.ok ? (estado.campos ?? {}) : {};
  const erroGeral = !estado.ok ? estado.erro : "";

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>
        <Button size="sm">
          <CalendarPlus />
          Novo evento
        </Button>
      </DialogTrigger>

      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>Novo evento</DialogTitle>
          <DialogDescription>
            Registre reuniões, campanhas, visitas e demais compromissos da instituição.
          </DialogDescription>
        </DialogHeader>

        <form action={formAction} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="space-y-4">
            {erroGeral ? (
              <p
                role="alert"
                className="rounded-lg border border-danger/20 bg-danger-bg px-3.5 py-3 text-sm font-medium text-danger"
              >
                {erroGeral}
              </p>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Título"
                htmlFor="evento-titulo"
                error={erros.titulo}
                required
                className="sm:col-span-2"
              >
                <Input
                  id="evento-titulo"
                  name="titulo"
                  placeholder="Reunião de pais"
                  maxLength={200}
                  required
                  aria-invalid={erros.titulo ? true : undefined}
                />
              </Field>

              <Field label="Tipo" htmlFor="evento-tipo" error={erros.tipo}>
                <Select id="evento-tipo" name="tipo" defaultValue="evento">
                  {SEQUENCIAS_COM.tipoEvento.map((tipo) => (
                    <option key={tipo} value={tipo}>
                      {rotuloTipoEvento[tipo]}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Data" htmlFor="evento-data" error={erros.data} required>
                <Input
                  id="evento-data"
                  name="data"
                  type="date"
                  defaultValue={dataPadrao}
                  required
                  aria-invalid={erros.data ? true : undefined}
                />
              </Field>

              <Field label="Hora de início" htmlFor="evento-hora-inicio" error={erros.hora_inicio}>
                <Input id="evento-hora-inicio" name="hora_inicio" type="time" />
              </Field>

              <Field label="Hora de término" htmlFor="evento-hora-fim" error={erros.hora_fim}>
                <Input id="evento-hora-fim" name="hora_fim" type="time" />
              </Field>

              <Field label="Local" htmlFor="evento-local" error={erros.local}>
                <Input id="evento-local" name="local" placeholder="Sala de multivariate" maxLength={200} />
              </Field>

              <Field
                label="Atendido vinculado"
                htmlFor="evento-atendido"
                error={erros.atendido_id}
                hint="Opcional: vincule o evento a um atendido."
              >
                <Select
                  id="evento-atendido"
                  name={atendidoId ? "atendido_id" : undefined}
                  value={atendidoId}
                  onChange={(evento) => setAtendidoId(evento.target.value)}
                >
                  <option value="">Não vinculado</option>
                  {atendidos.map((atendido) => (
                    <option key={atendido.id} value={String(atendido.id)}>
                      {atendido.nome}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field
                label="Descrição"
                htmlFor="evento-descricao"
                error={erros.descricao}
                className="sm:col-span-2"
              >
                <Textarea
                  id="evento-descricao"
                  name="descricao"
                  rows={3}
                  maxLength={2000}
                  placeholder="Pauta, materiais necessários, confirmou presença..."
                />
              </Field>
            </div>
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={pending}>
              Salvar evento
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
