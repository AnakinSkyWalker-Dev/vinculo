"use client";

import * as React from "react";
import { toast } from "sonner";
import { Plus, Receipt } from "lucide-react";
import { salvarDespesa } from "@/lib/acoes/financeiro";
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
import { Field, Input, Select } from "@/components/ui/input";
import { ROTULO_CATEGORIA, ROTULO_FORMA_PAGAMENTO, ROTULO_STATUS_DESPESA } from "@/lib/rotulos";

/** Dialogo de registro de despesa com validacao campo a campo. */
export function DialogoDespesa({ dataPadrao }: { dataPadrao: string }) {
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
    const resultado = await salvarDespesa(estadoAtual, formData);
    if (resultado.ok) {
      toast.success(resultado.mensagem ?? "Despesa registrada.");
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
          Registrar despesa
        </Button>
      </DialogTrigger>

      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Receipt className="size-5 text-brand-600" aria-hidden />
            Registrar despesa
          </DialogTitle>
          <DialogDescription>
            Registre as saídas de recursos. Despesas anuladas não entram nos totais nem no
            saldo do período.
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
              <Field
                label="Descrição"
                htmlFor="despesa-descricao"
                required
                error={erroDo("descricao")}
                className="sm:col-span-2"
              >
                <Input
                  id="despesa-descricao"
                  name="descricao"
                  defaultValue=""
                  placeholder="Ex.: Compra de material de limpeza"
                  required
                  aria-invalid={erroDo("descricao") ? true : undefined}
                  aria-describedby={erroDo("descricao") ? "despesa-descricao-erro" : undefined}
                />
              </Field>

              <Field label="Categoria" htmlFor="despesa-categoria" required error={erroDo("categoria")}>
                <Select
                  id="despesa-categoria"
                  name="categoria"
                  defaultValue="material_consumivel"
                  aria-invalid={erroDo("categoria") ? true : undefined}
                  aria-describedby={erroDo("categoria") ? "despesa-categoria-erro" : undefined}
                >
                  {Object.entries(ROTULO_CATEGORIA).map(([valor, rotulo]) => (
                    <option key={valor} value={valor}>
                      {rotulo}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Data" htmlFor="despesa-data" required error={erroDo("data")}>
                <Input
                  id="despesa-data"
                  name="data"
                  type="date"
                  defaultValue={dataPadrao}
                  required
                  aria-invalid={erroDo("data") ? true : undefined}
                  aria-describedby={erroDo("data") ? "despesa-data-erro" : undefined}
                />
              </Field>

              <Field label="Valor (R$)" htmlFor="despesa-valor" required error={erroDo("valor")}>
                <Input
                  id="despesa-valor"
                  name="valor"
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue="0"
                  inputMode="decimal"
                  required
                  aria-invalid={erroDo("valor") ? true : undefined}
                  aria-describedby={erroDo("valor") ? "despesa-valor-erro" : undefined}
                />
              </Field>

              <Field label="Forma de pagamento" htmlFor="despesa-forma" error={erroDo("forma_pagamento")}>
                <Select
                  id="despesa-forma"
                  name="forma_pagamento"
                  defaultValue=""
                  aria-invalid={erroDo("forma_pagamento") ? true : undefined}
                >
                  <option value="">Não informada</option>
                  {Object.entries(ROTULO_FORMA_PAGAMENTO).map(([valor, rotulo]) => (
                    <option key={valor} value={valor}>
                      {rotulo}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Fornecedor" htmlFor="despesa-fornecedor" error={erroDo("fornecedor")}>
                <Input
                  id="despesa-fornecedor"
                  name="fornecedor"
                  defaultValue=""
                  placeholder="Razão social ou nome"
                  aria-invalid={erroDo("fornecedor") ? true : undefined}
                />
              </Field>

              <Field label="Documento" htmlFor="despesa-documento" error={erroDo("documento")}>
                <Input
                  id="despesa-documento"
                  name="documento"
                  defaultValue=""
                  placeholder="Nota fiscal ou recibo"
                  aria-invalid={erroDo("documento") ? true : undefined}
                />
              </Field>

              <Field label="Status" htmlFor="despesa-status" error={erroDo("status")}>
                <Select id="despesa-status" name="status" defaultValue="registrada">
                  {Object.entries(ROTULO_STATUS_DESPESA).map(([valor, rotulo]) => (
                    <option key={valor} value={valor}>
                      {rotulo}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={pending}>
              Salvar despesa
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
