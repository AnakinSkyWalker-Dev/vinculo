"use client";

import * as React from "react";
import { toast } from "sonner";
import { HeartHandshake, Plus } from "lucide-react";
import { salvarDoacao } from "@/lib/acoes/financeiro";
import type { ResultadoAcao } from "@/lib/validacao";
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
import {
  ROTULO_DOADOR_TIPO,
  ROTULO_FORMA_PAGAMENTO,
  ROTULO_STATUS_DOACAO,
  ROTULO_TIPO_DOACAO,
} from "@/lib/rotulos";

/** Dialogo de registro de doacao com validacao campo a campo. */
export function DialogoDoacao({ dataPadrao }: { dataPadrao: string }) {
  const [aberto, setAberto] = React.useState(false);
  const formRef = React.useRef<HTMLFormElement>(null);
  const [estado, formAction, pending] = React.useActionState(executar, {
    ok: false,
    erro: "",
  } as ResultadoAcao);

  /**
   * Encaminha a submissao para a Server Action e trata o sucesso aqui (fora de
   * um efeito): feedback por toast, limpeza do formulario e fechamento.
   */
  async function executar(
    estadoAtual: ResultadoAcao,
    formData: FormData,
  ): Promise<ResultadoAcao> {
    const resultado = await salvarDoacao(estadoAtual, formData);
    if (resultado.ok) {
      toast.success(resultado.mensagem ?? "Doação registrada.");
      formRef.current?.reset();
      setAberto(false);
    }
    return resultado;
  }

  const erro = estado.ok ? null : estado.erro;
  const campos: Record<string, string> = estado.ok ? {} : (estado.campos ?? {});

  function erroDo(campo: string): string | undefined {
    return campos[campo];
  }

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>
        <Button>
          <Plus aria-hidden />
          Registrar doação
        </Button>
      </DialogTrigger>

      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <HeartHandshake className="size-5 text-brand-600" aria-hidden />
            Registrar doação
          </DialogTitle>
          <DialogDescription>
            Registre a entrada de recursos ou materiais. Doações anuladas não entram nos
            totais apresentados.
          </DialogDescription>
        </DialogHeader>

        <form ref={formRef} action={formAction}>
          <DialogBody className="space-y-4">
            {erro && (
              <p
                role="alert"
                className="rounded-lg border border-danger/20 bg-danger-bg px-3.5 py-2.5 text-sm font-medium text-danger"
              >
                {erro}
              </p>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Tipo de doação" htmlFor="doacao-tipo" required error={erroDo("tipo")}>
                <Select
                  id="doacao-tipo"
                  name="tipo"
                  defaultValue="financeira"
                  aria-invalid={erroDo("tipo") ? true : undefined}
                  aria-describedby={erroDo("tipo") ? "doacao-tipo-erro" : undefined}
                >
                  {Object.entries(ROTULO_TIPO_DOACAO).map(([valor, rotulo]) => (
                    <option key={valor} value={valor}>
                      {rotulo}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Data" htmlFor="doacao-data" required error={erroDo("data")}>
                <Input
                  id="doacao-data"
                  name="data"
                  type="date"
                  defaultValue={dataPadrao}
                  required
                  aria-invalid={erroDo("data") ? true : undefined}
                  aria-describedby={erroDo("data") ? "doacao-data-erro" : undefined}
                />
              </Field>

              <Field
                label="Doador"
                htmlFor="doacao-doador"
                required
                error={erroDo("doador_nome")}
                className="sm:col-span-2"
              >
                <Input
                  id="doacao-doador"
                  name="doador_nome"
                  defaultValue=""
                  placeholder="Nome do doador ou da instituição"
                  required
                  aria-invalid={erroDo("doador_nome") ? true : undefined}
                  aria-describedby={erroDo("doador_nome") ? "doacao-doador-erro" : undefined}
                />
              </Field>

              <Field label="Tipo do doador" htmlFor="doacao-doador-tipo" error={erroDo("doador_tipo")}>
                <Select
                  id="doacao-doador-tipo"
                  name="doador_tipo"
                  defaultValue="pessoa_fisica"
                  aria-invalid={erroDo("doador_tipo") ? true : undefined}
                >
                  {Object.entries(ROTULO_DOADOR_TIPO).map(([valor, rotulo]) => (
                    <option key={valor} value={valor}>
                      {rotulo}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Forma de recebimento" htmlFor="doacao-forma" error={erroDo("forma")}>
                <Select id="doacao-forma" name="forma" defaultValue="" aria-invalid={erroDo("forma") ? true : undefined}>
                  <option value="">Não informada</option>
                  {Object.entries(ROTULO_FORMA_PAGAMENTO).map(([valor, rotulo]) => (
                    <option key={valor} value={valor}>
                      {rotulo}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Valor (R$)" htmlFor="doacao-valor" error={erroDo("valor")}>
                <Input
                  id="doacao-valor"
                  name="valor"
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue="0"
                  inputMode="decimal"
                  aria-invalid={erroDo("valor") ? true : undefined}
                  aria-describedby={erroDo("valor") ? "doacao-valor-erro" : undefined}
                />
              </Field>

              <Field label="Documento" htmlFor="doacao-documento" error={erroDo("documento")}>
                <Input
                  id="doacao-documento"
                  name="documento"
                  placeholder="CPF/CNPJ ou Recibo"
                  aria-invalid={erroDo("documento") ? true : undefined}
                />
              </Field>

              <Field label="Contato" htmlFor="doacao-contato" error={erroDo("contato")}>
                <Input
                  id="doacao-contato"
                  name="contato"
                  placeholder="E-mail ou telefone"
                  aria-invalid={erroDo("contato") ? true : undefined}
                />
              </Field>

              <Field label="Status" htmlFor="doacao-status" error={erroDo("status")}>
                <Select id="doacao-status" name="status" defaultValue="registrada">
                  {Object.entries(ROTULO_STATUS_DOACAO).map(([valor, rotulo]) => (
                    <option key={valor} value={valor}>
                      {rotulo}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field
                label="Descrição"
                htmlFor="doacao-descricao"
                error={erroDo("descricao")}
                className="sm:col-span-2"
                hint="Detalhe o item doado, a campanha ou a finalidade do recurso."
              >
                <Textarea
                  id="doacao-descricao"
                  name="descricao"
                  placeholder="Ex.: 20 cestas básicas para as famílias atendidas"
                  aria-invalid={erroDo("descricao") ? true : undefined}
                />
              </Field>
            </div>
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={pending}>
              Salvar doação
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
