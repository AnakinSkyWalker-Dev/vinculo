"use client";

import * as React from "react";
import { toast } from "sonner";
import { Info, PackagePlus } from "lucide-react";
import { registrarMovimentoEstoque } from "@/lib/acoes/financeiro";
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

export interface ItemParaMovimento {
  id: number;
  nome: string;
  unidade: string;
}

/** Dialogo de registro de entrada ou saida de material. */
export function DialogoMovimentoEstoque({
  itens,
  dataPadrao,
}: {
  itens: ItemParaMovimento[];
  dataPadrao: string;
}) {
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
    const resultado = await registrarMovimentoEstoque(estadoAtual, formData);
    if (resultado.ok) {
      toast.success(resultado.mensagem ?? "Movimento registrado.");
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
        <Button variant="secondary">
          <PackagePlus aria-hidden />
          Registrar movimento
        </Button>
      </DialogTrigger>

      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PackagePlus className="size-5 text-brand-600" aria-hidden />
            Registrar movimento
          </DialogTitle>
          <DialogDescription>
            Entradas somam ao saldo do item e saídas subtraem. Cada movimento fica
            registrado com data, origem e responsável.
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
              <Field label="Item" htmlFor="movimento-item" required error={erroDo("item_id")}>
                <Select
                  id="movimento-item"
                  name="item_id"
                  defaultValue={itens[0] ? String(itens[0].id) : ""}
                  required
                  aria-invalid={erroDo("item_id") ? true : undefined}
                  aria-describedby={erroDo("item_id") ? "movimento-item-erro" : undefined}
                >
                  {itens.length === 0 && <option value="">Nenhum item cadastrado</option>}
                  {itens.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nome} ({item.unidade})
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Tipo de movimento" htmlFor="movimento-tipo" required error={erroDo("tipo")}>
                <Select id="movimento-tipo" name="tipo" defaultValue="entrada" required>
                  <option value="entrada">Entrada</option>
                  <option value="saida">Saída</option>
                </Select>
              </Field>

              <Field
                label="Quantidade"
                htmlFor="movimento-quantidade"
                required
                error={erroDo("quantidade")}
              >
                <Input
                  id="movimento-quantidade"
                  name="quantidade"
                  type="number"
                  min="0"
                  step="1"
                  defaultValue="1"
                  inputMode="numeric"
                  required
                  aria-invalid={erroDo("quantidade") ? true : undefined}
                  aria-describedby={erroDo("quantidade") ? "movimento-quantidade-erro" : undefined}
                />
              </Field>

              <Field label="Data" htmlFor="movimento-data" required error={erroDo("data")}>
                <Input
                  id="movimento-data"
                  name="data"
                  type="date"
                  defaultValue={dataPadrao}
                  required
                  aria-invalid={erroDo("data") ? true : undefined}
                  aria-describedby={erroDo("data") ? "movimento-data-erro" : undefined}
                />
              </Field>

              <Field
                label="Origem"
                htmlFor="movimento-origem"
                error={erroDo("origem")}
                hint="Ex.: doação, compra, uso em atendimento."
                className="sm:col-span-2"
              >
                <Input
                  id="movimento-origem"
                  name="origem"
                  defaultValue=""
                  placeholder="De onde veio ou para onde foi o material"
                  aria-invalid={erroDo("origem") ? true : undefined}
                />
              </Field>

              <Field
                label="Observação"
                htmlFor="movimento-observacao"
                error={erroDo("observacao")}
                className="sm:col-span-2"
              >
                <Textarea
                  id="movimento-observacao"
                  name="observacao"
                  placeholder="Informações adicionais sobre o movimento"
                  aria-invalid={erroDo("observacao") ? true : undefined}
                />
              </Field>
            </div>

            <p className="flex items-start gap-2 rounded-lg border border-line bg-surface-muted/60 px-3.5 py-2.5 text-xs leading-relaxed text-fg-muted">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                O saldo do item é sempre recalculado a partir do histórico de movimentos,
                garantindo a rastreabilidade de cada entrada e saída.
              </span>
            </p>
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={pending}>
              Registrar movimento
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
