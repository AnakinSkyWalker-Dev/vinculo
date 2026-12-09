"use client";

import * as React from "react";
import { useActionState } from "react";
import { FilePlus2 } from "lucide-react";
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
import { salvarDocumento } from "@/lib/acoes/pessoas";
import type { ResultadoAcao } from "@/lib/validacao";
import { ROTULO_ENTIDADE } from "../../atendidos/components/rotulos";
import { prepararFormulario } from "../../atendidos/components/formulario-base";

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
  const [aberto, setAberto] = React.useState(false);
  const [chave, setChave] = React.useState(0);
  const [tipoEntidade, setTipoEntidade] = React.useState("atendido");

  const [estado, formAction, pending] = useActionState<ResultadoAcao, FormData>(
    async (estadoAtual, formData) => salvarDocumento(estadoAtual, prepararFormulario(formData)),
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
  }, [estado]);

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
        <Button>
          <FilePlus2 className="size-4" /> {rotuloBotao}
        </Button>
      </DialogTrigger>

      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>Registrar documento</DialogTitle>
          <DialogDescription>
            Registre a referência do documento (título, tipo e endereço do arquivo). O arquivo em si
            fica no repositório oficial da instituição, conforme a política de privacidade.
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
              <Field label="Tipo de entidade" htmlFor="entidade_tipo" error={erro("entidade_tipo")}>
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
                <Field label="Atendido vinculado" htmlFor="entidade_id" error={erro("entidade_id")}>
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

              <Field label="Título" htmlFor="titulo" error={erro("titulo")} required>
                <Input
                  id="titulo"
                  name="titulo"
                  defaultValue=""
                  placeholder="Ex.: Termo de autorização de imagem"
                  aria-invalid={Boolean(erro("titulo"))}
                  aria-describedby={erro("titulo") ? "titulo-erro" : undefined}
                  required
                />
              </Field>

              <Field label="Tipo do documento" htmlFor="tipo" error={erro("tipo")}>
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
                error={erro("arquivo_url")}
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

              <Field label="Descrição" htmlFor="descricao" error={erro("descricao")} className="sm:col-span-2">
                <Textarea id="descricao" name="descricao" defaultValue="" />
              </Field>
            </div>

            <DialogFooter>
              <Button type="submit" loading={pending}>
                Salvar documento
              </Button>
            </DialogFooter>
          </form>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
