"use client";

import { Info, PackagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DialogoFormulario } from "@/components/ui/dialogo-formulario";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { registrarMovimentoEstoque } from "@/lib/acoes/financeiro";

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
  return (
    <DialogoFormulario
      trigger={
        <Button variant="secondary">
          <PackagePlus aria-hidden />
          Registrar movimento
        </Button>
      }
      titulo={
        <span className="flex items-center gap-2">
          <PackagePlus className="size-5 text-brand-600" aria-hidden />
          Registrar movimento
        </span>
      }
      descricao="Entradas somam ao saldo do item e saídas subtraem. Cada movimento fica registrado com data, origem e responsável."
      acao={registrarMovimentoEstoque}
      rotuloEnviar="Registrar movimento"
      mensagemSucesso="Movimento registrado."
    >
      {({ erroDoCampo }) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Item" htmlFor="movimento-item" required error={erroDoCampo("item_id")}>
              <Select
                id="movimento-item"
                name="item_id"
                defaultValue={itens[0] ? String(itens[0].id) : ""}
                required
                aria-invalid={erroDoCampo("item_id") ? true : undefined}
                aria-describedby={erroDoCampo("item_id") ? "movimento-item-erro" : undefined}
              >
                {itens.length === 0 && <option value="">Nenhum item cadastrado</option>}
                {itens.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nome} ({item.unidade})
                  </option>
                ))}
              </Select>
            </Field>

            <Field
              label="Tipo de movimento"
              htmlFor="movimento-tipo"
              required
              error={erroDoCampo("tipo")}
            >
              <Select id="movimento-tipo" name="tipo" defaultValue="entrada" required>
                <option value="entrada">Entrada</option>
                <option value="saida">Saída</option>
              </Select>
            </Field>

            <Field
              label="Quantidade"
              htmlFor="movimento-quantidade"
              required
              error={erroDoCampo("quantidade")}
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
                aria-invalid={erroDoCampo("quantidade") ? true : undefined}
                aria-describedby={erroDoCampo("quantidade") ? "movimento-quantidade-erro" : undefined}
              />
            </Field>

            <Field label="Data" htmlFor="movimento-data" required error={erroDoCampo("data")}>
              <Input
                id="movimento-data"
                name="data"
                type="date"
                defaultValue={dataPadrao}
                required
                aria-invalid={erroDoCampo("data") ? true : undefined}
                aria-describedby={erroDoCampo("data") ? "movimento-data-erro" : undefined}
              />
            </Field>

            <Field
              label="Origem"
              htmlFor="movimento-origem"
              error={erroDoCampo("origem")}
              hint="Ex.: doação, compra, uso em atendimento."
              className="sm:col-span-2"
            >
              <Input
                id="movimento-origem"
                name="origem"
                defaultValue=""
                placeholder="De onde veio ou para onde foi o material"
                aria-invalid={erroDoCampo("origem") ? true : undefined}
              />
            </Field>

            <Field
              label="Observação"
              htmlFor="movimento-observacao"
              error={erroDoCampo("observacao")}
              className="sm:col-span-2"
            >
              <Textarea
                id="movimento-observacao"
                name="observacao"
                placeholder="Informações adicionais sobre o movimento"
                aria-invalid={erroDoCampo("observacao") ? true : undefined}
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
        </>
      )}
    </DialogoFormulario>
  );
}
