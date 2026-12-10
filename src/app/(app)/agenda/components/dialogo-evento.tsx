"use client";

import * as React from "react";
import { CalendarPlus } from "lucide-react";
import { salvarEvento } from "@/lib/acoes/comunicacao";
import { rotuloTipoEvento, SEQUENCIAS_COM } from "@/lib/validacao";
import { Button } from "@/components/ui/button";
import { DialogoFormulario } from "@/components/ui/dialogo-formulario";
import { Field, Input, Select, Textarea } from "@/components/ui/input";

export function DialogoNovoEvento({
  dataPadrao,
  atendidos,
}: {
  dataPadrao: string;
  atendidos: { id: number; nome: string }[];
}) {
  const [atendidoId, setAtendidoId] = React.useState("");

  return (
    <DialogoFormulario
      trigger={
        <Button size="sm">
          <CalendarPlus />
          Novo evento
        </Button>
      }
      tamanho="lg"
      titulo="Novo evento"
      descricao="Registre reuniões, campanhas, visitas e demais compromissos da instituição."
      acao={salvarEvento}
      rotuloEnviar="Salvar evento"
      mensagemSucesso="Evento agendado."
      aoAbrir={() => setAtendidoId("")}
    >
      {({ erroDoCampo }) => (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Título"
            htmlFor="evento-titulo"
            error={erroDoCampo("titulo")}
            required
            className="sm:col-span-2"
          >
            <Input
              id="evento-titulo"
              name="titulo"
              placeholder="Reunião de pais"
              maxLength={200}
              required
              aria-invalid={erroDoCampo("titulo") ? true : undefined}
            />
          </Field>

          <Field label="Tipo" htmlFor="evento-tipo" error={erroDoCampo("tipo")}>
            <Select id="evento-tipo" name="tipo" defaultValue="evento">
              {SEQUENCIAS_COM.tipoEvento.map((tipo) => (
                <option key={tipo} value={tipo}>
                  {rotuloTipoEvento[tipo]}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Data" htmlFor="evento-data" error={erroDoCampo("data")} required>
            <Input
              id="evento-data"
              name="data"
              type="date"
              defaultValue={dataPadrao}
              required
              aria-invalid={erroDoCampo("data") ? true : undefined}
            />
          </Field>

          <Field label="Hora de início" htmlFor="evento-hora-inicio" error={erroDoCampo("hora_inicio")}>
            <Input id="evento-hora-inicio" name="hora_inicio" type="time" />
          </Field>

          <Field label="Hora de término" htmlFor="evento-hora-fim" error={erroDoCampo("hora_fim")}>
            <Input id="evento-hora-fim" name="hora_fim" type="time" />
          </Field>

          <Field label="Local" htmlFor="evento-local" error={erroDoCampo("local")}>
            <Input id="evento-local" name="local" placeholder="Sala de multivariate" maxLength={200} />
          </Field>

          <Field
            label="Atendido vinculado"
            htmlFor="evento-atendido"
            error={erroDoCampo("atendido_id")}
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
            error={erroDoCampo("descricao")}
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
      )}
    </DialogoFormulario>
  );
}
