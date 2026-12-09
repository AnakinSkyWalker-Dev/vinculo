"use client";

import * as React from "react";
import { toast } from "sonner";
import { PackagePlus, Plus } from "lucide-react";
import { salvarItemEstoque } from "@/lib/acoes/financeiro";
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
import { Field, Input } from "@/components/ui/input";

const UNIDADES = ["un", "cx", "kg", "g", "L", "mL", "m", "pct", "m²"];

/** Dialogo de cadastro de item do catalogo de estoque. */
export function DialogoItemEstoque() {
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
    const resultado = await salvarItemEstoque(estadoAtual, formData);
    if (resultado.ok) {
      toast.success(resultado.mensagem ?? "Item cadastrado.");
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
          Novo item
        </Button>
      </DialogTrigger>

      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PackagePlus className="size-5 text-brand-600" aria-hidden />
            Novo item
          </DialogTitle>
          <DialogDescription>
            Cadastre um material no catálogo. O saldo do item é calculado a partir dos
            movimentos registrados.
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
              <Field label="Nome do item" htmlFor="item-nome" required error={erroDo("nome")}>
                <Input
                  id="item-nome"
                  name="nome"
                  defaultValue=""
                  placeholder="Ex.: Papel A4 75g"
                  required
                  aria-invalid={erroDo("nome") ? true : undefined}
                  aria-describedby={erroDo("nome") ? "item-nome-erro" : undefined}
                />
              </Field>

              <Field label="Categoria" htmlFor="item-categoria" required error={erroDo("categoria")}>
                <Input
                  id="item-categoria"
                  name="categoria"
                  defaultValue=""
                  placeholder="Ex.: Material de consumo"
                  required
                  aria-invalid={erroDo("categoria") ? true : undefined}
                  aria-describedby={erroDo("categoria") ? "item-categoria-erro" : undefined}
                />
              </Field>

              <Field label="Unidade" htmlFor="item-unidade" required error={erroDo("unidade")}>
                <Input
                  id="item-unidade"
                  name="unidade"
                  defaultValue="un"
                  list="estoque-unidades"
                  required
                  aria-invalid={erroDo("unidade") ? true : undefined}
                  aria-describedby={erroDo("unidade") ? "item-unidade-erro" : undefined}
                />
                <datalist id="estoque-unidades">
                  {UNIDADES.map((unidade) => (
                    <option key={unidade} value={unidade}>
                      {unidade}
                    </option>
                  ))}
                </datalist>
              </Field>

              <Field
                label="Quantidade mínima"
                htmlFor="item-minimo"
                error={erroDo("quantidade_minima")}
                hint="Abaixo deste saldo o item entra em alerta."
              >
                <Input
                  id="item-minimo"
                  name="quantidade_minima"
                  type="number"
                  min="0"
                  step="1"
                  defaultValue="0"
                  inputMode="numeric"
                  aria-invalid={erroDo("quantidade_minima") ? true : undefined}
                />
              </Field>
            </div>
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={pending}>
              Cadastrar item
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
