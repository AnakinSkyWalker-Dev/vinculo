"use client";

import { PackagePlus, Plus } from "lucide-react";
import { salvarItemEstoque } from "@/lib/acoes/financeiro";
import { Button } from "@/components/ui/button";
import { DialogoFormulario } from "@/components/ui/dialogo-formulario";
import { Field, Input } from "@/components/ui/input";

const UNIDADES = ["un", "cx", "kg", "g", "L", "mL", "m", "pct", "m²"];

/** Dialogo de cadastro de item do catalogo de estoque. */
export function DialogoItemEstoque() {
  return (
    <DialogoFormulario
      trigger={
        <Button>
          <Plus aria-hidden />
          Novo item
        </Button>
      }
      titulo={
        <span className="flex items-center gap-2">
          <PackagePlus className="size-5 text-brand-600" aria-hidden />
          Novo item
        </span>
      }
      descricao="Cadastre um material no catálogo. O saldo do item é calculado a partir dos movimentos registrados."
      acao={salvarItemEstoque}
      rotuloEnviar="Cadastrar item"
      mensagemSucesso="Item cadastrado."
    >
      {({ erroDoCampo }) => (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome do item" htmlFor="item-nome" required error={erroDoCampo("nome")}>
            <Input
              id="item-nome"
              name="nome"
              defaultValue=""
              placeholder="Ex.: Papel A4 75g"
              required
              aria-invalid={erroDoCampo("nome") ? true : undefined}
              aria-describedby={erroDoCampo("nome") ? "item-nome-erro" : undefined}
            />
          </Field>

          <Field
            label="Categoria"
            htmlFor="item-categoria"
            required
            error={erroDoCampo("categoria")}
          >
            <Input
              id="item-categoria"
              name="categoria"
              defaultValue=""
              placeholder="Ex.: Material de consumo"
              required
              aria-invalid={erroDoCampo("categoria") ? true : undefined}
              aria-describedby={erroDoCampo("categoria") ? "item-categoria-erro" : undefined}
            />
          </Field>

          <Field label="Unidade" htmlFor="item-unidade" required error={erroDoCampo("unidade")}>
            <Input
              id="item-unidade"
              name="unidade"
              defaultValue="un"
              list="estoque-unidades"
              required
              aria-invalid={erroDoCampo("unidade") ? true : undefined}
              aria-describedby={erroDoCampo("unidade") ? "item-unidade-erro" : undefined}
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
            error={erroDoCampo("quantidade_minima")}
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
              aria-invalid={erroDoCampo("quantidade_minima") ? true : undefined}
            />
          </Field>
        </div>
      )}
    </DialogoFormulario>
  );
}
