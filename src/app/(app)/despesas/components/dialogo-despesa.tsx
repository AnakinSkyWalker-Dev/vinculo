"use client";

import { Plus, Receipt } from "lucide-react";
import { salvarDespesa } from "@/lib/acoes/financeiro";
import { Button } from "@/components/ui/button";
import { DialogoFormulario } from "@/components/ui/dialogo-formulario";
import { Field, Input, Select } from "@/components/ui/input";
import { rotuloCategoriaDespesa, rotuloFormaPagamento, rotuloStatusDespesa } from "@/lib/validacao";

/** Dialogo de registro de despesa com validacao campo a campo. */
export function DialogoDespesa({ dataPadrao }: { dataPadrao: string }) {
  return (
    <DialogoFormulario
      trigger={
        <Button>
          <Plus aria-hidden />
          Registrar despesa
        </Button>
      }
      tamanho="lg"
      titulo={
        <span className="flex items-center gap-2">
          <Receipt className="size-5 text-brand-600" aria-hidden />
          Registrar despesa
        </span>
      }
      descricao="Registre as saídas de recursos. Despesas anuladas não entram nos totais nem no saldo do período."
      acao={salvarDespesa}
      rotuloEnviar="Salvar despesa"
      mensagemSucesso="Despesa registrada."
    >
      {({ erroDoCampo }) => (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Descrição"
            htmlFor="despesa-descricao"
            required
            error={erroDoCampo("descricao")}
            className="sm:col-span-2"
          >
            <Input
              id="despesa-descricao"
              name="descricao"
              defaultValue=""
              placeholder="Ex.: Compra de material de limpeza"
              required
              aria-invalid={erroDoCampo("descricao") ? true : undefined}
              aria-describedby={erroDoCampo("descricao") ? "despesa-descricao-erro" : undefined}
            />
          </Field>

          <Field
            label="Categoria"
            htmlFor="despesa-categoria"
            required
            error={erroDoCampo("categoria")}
          >
            <Select
              id="despesa-categoria"
              name="categoria"
              defaultValue="material_consumivel"
              aria-invalid={erroDoCampo("categoria") ? true : undefined}
              aria-describedby={erroDoCampo("categoria") ? "despesa-categoria-erro" : undefined}
            >
              {Object.entries(rotuloCategoriaDespesa).map(([valor, rotulo]) => (
                <option key={valor} value={valor}>
                  {rotulo}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Data" htmlFor="despesa-data" required error={erroDoCampo("data")}>
            <Input
              id="despesa-data"
              name="data"
              type="date"
              defaultValue={dataPadrao}
              required
              aria-invalid={erroDoCampo("data") ? true : undefined}
              aria-describedby={erroDoCampo("data") ? "despesa-data-erro" : undefined}
            />
          </Field>

          <Field label="Valor (R$)" htmlFor="despesa-valor" required error={erroDoCampo("valor")}>
            <Input
              id="despesa-valor"
              name="valor"
              type="number"
              min="0"
              step="0.01"
              defaultValue="0"
              inputMode="decimal"
              required
              aria-invalid={erroDoCampo("valor") ? true : undefined}
              aria-describedby={erroDoCampo("valor") ? "despesa-valor-erro" : undefined}
            />
          </Field>

          <Field
            label="Forma de pagamento"
            htmlFor="despesa-forma"
            error={erroDoCampo("forma_pagamento")}
          >
            <Select
              id="despesa-forma"
              name="forma_pagamento"
              defaultValue=""
              aria-invalid={erroDoCampo("forma_pagamento") ? true : undefined}
            >
              <option value="">Não informada</option>
              {Object.entries(rotuloFormaPagamento).map(([valor, rotulo]) => (
                <option key={valor} value={valor}>
                  {rotulo}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Fornecedor" htmlFor="despesa-fornecedor" error={erroDoCampo("fornecedor")}>
            <Input
              id="despesa-fornecedor"
              name="fornecedor"
              defaultValue=""
              placeholder="Razão social ou nome"
              aria-invalid={erroDoCampo("fornecedor") ? true : undefined}
            />
          </Field>

          <Field label="Documento" htmlFor="despesa-documento" error={erroDoCampo("documento")}>
            <Input
              id="despesa-documento"
              name="documento"
              defaultValue=""
              placeholder="Nota fiscal ou recibo"
              aria-invalid={erroDoCampo("documento") ? true : undefined}
            />
          </Field>

          <Field label="Status" htmlFor="despesa-status" error={erroDoCampo("status")}>
            <Select id="despesa-status" name="status" defaultValue="registrada">
              {Object.entries(rotuloStatusDespesa).map(([valor, rotulo]) => (
                <option key={valor} value={valor}>
                  {rotulo}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      )}
    </DialogoFormulario>
  );
}
