"use client";

import * as React from "react";
import { FilePlus2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DialogoFormulario } from "@/components/ui/dialogo-formulario";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { salvarDocumento } from "@/lib/acoes/pessoas";
import { ROTULO_ENTIDADE } from "@/components/comuns/rotulos";
import { prepararFormulario } from "@/lib/formularios";

export interface OpcaoAtendidoDocumento {
  id: number;
  nome: string;
  codigo: string;
}

/**
 * Dialog de registro de documento. O sistema organiza apenas a referencia ao
 * documento — o arquivo permanece no repositorio oficial da instituicao.
 */
export function DialogoDocumento({
  atendidos,
  rotuloBotao = "Novo documento",
}: {
  atendidos: OpcaoAtendidoDocumento[];
  rotuloBotao?: string;
}) {
  const [tipoEntidade, setTipoEntidade] = React.useState("atendido");

  return (
    <DialogoFormulario
      trigger={
        <Button>
          <FilePlus2 className="size-4" /> {rotuloBotao}
        </Button>
      }
      tamanho="lg"
      titulo="Registrar documento"
      descricao="Registre a referência do documento (título, tipo e endereço do arquivo). O arquivo em si fica no repositório oficial da instituição, conforme a política de privacidade."
      acao={(estado, formData) => salvarDocumento(estado, prepararFormulario(formData))}
      rotuloEnviar="Salvar documento"
      mensagemSucesso="Documento registrado."
      aoAbrir={() => setTipoEntidade("atendido")}
    >
      {({ erroDoCampo }) => (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tipo de entidade" htmlFor="entidade_tipo" error={erroDoCampo("entidade_tipo")}>
            <Select
              id="entidade_tipo"
              name="entidade_tipo"
              value={tipoEntidade}
              onChange={(evento) => setTipoEntidade(evento.target.value)}
            >
              {Object.entries(ROTULO_ENTIDADE).map(([valor, rotulo]) => (
                <option key={valor} value={valor}>
                  {rotulo}
                </option>
              ))}
            </Select>
          </Field>

          {tipoEntidade === "atendido" && (
            <Field label="Atendido vinculado" htmlFor="entidade_id" error={erroDoCampo("entidade_id")}>
              <Select id="entidade_id" name="entidade_id" defaultValue="">
                <option value="">Não vinculado</option>
                {atendidos.map((atendido) => (
                  <option key={atendido.id} value={atendido.id}>
                    {atendido.nome} ({atendido.codigo})
                  </option>
                ))}
              </Select>
            </Field>
          )}

          <Field label="Título" htmlFor="titulo" error={erroDoCampo("titulo")} required>
            <Input
              id="titulo"
              name="titulo"
              defaultValue=""
              placeholder="Ex.: Termo de autorização de imagem"
              aria-invalid={Boolean(erroDoCampo("titulo"))}
              aria-describedby={erroDoCampo("titulo") ? "titulo-erro" : undefined}
              required
            />
          </Field>

          <Field label="Tipo do documento" htmlFor="tipo" error={erroDoCampo("tipo")}>
            <Input
              id="tipo"
              name="tipo"
              defaultValue=""
              placeholder="Ex.: Autorização, laudo, termo"
            />
          </Field>

          <Field
            label="Endereço do arquivo"
            htmlFor="arquivo_url"
            error={erroDoCampo("arquivo_url")}
            hint="Link no repositório oficial da instituição (ex.: Google Drive)"
            className="sm:col-span-2"
          >
            <Input
              id="arquivo_url"
              name="arquivo_url"
              type="url"
              defaultValue=""
              placeholder="https://drive.google.com/..."
            />
          </Field>

          <Field
            label="Descrição"
            htmlFor="descricao"
            error={erroDoCampo("descricao")}
            className="sm:col-span-2"
          >
            <Textarea id="descricao" name="descricao" defaultValue="" />
          </Field>
        </div>
      )}
    </DialogoFormulario>
  );
}
