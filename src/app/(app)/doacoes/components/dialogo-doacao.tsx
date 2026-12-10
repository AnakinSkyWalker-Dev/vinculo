"use client";

import { HeartHandshake, Plus } from "lucide-react";
import { salvarDoacao } from "@/lib/acoes/financeiro";
import { Button } from "@/components/ui/button";
import { DialogoFormulario } from "@/components/ui/dialogo-formulario";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import {
  ROTULO_DOADOR_TIPO,
  ROTULO_FORMA_PAGAMENTO,
  ROTULO_STATUS_DOACAO,
  ROTULO_TIPO_DOACAO,
} from "@/lib/rotulos";

/** Dialogo de registro de doacao com validacao campo a campo. */
export function DialogoDoacao({ dataPadrao }: { dataPadrao: string }) {
  return (
    <DialogoFormulario
      trigger={
        <Button>
          <Plus aria-hidden />
          Registrar doação
        </Button>
      }
      tamanho="lg"
      titulo={
        <span className="flex items-center gap-2">
          <HeartHandshake className="size-5 text-brand-600" aria-hidden />
          Registrar doação
        </span>
      }
      descricao="Registre a entrada de recursos ou materiais. Doações anuladas não entram nos totais apresentados."
      acao={salvarDoacao}
      rotuloEnviar="Salvar doação"
      mensagemSucesso="Doação registrada."
    >
      {({ erroDoCampo }) => (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tipo de doação" htmlFor="doacao-tipo" required error={erroDoCampo("tipo")}>
            <Select
              id="doacao-tipo"
              name="tipo"
              defaultValue="financeira"
              aria-invalid={erroDoCampo("tipo") ? true : undefined}
              aria-describedby={erroDoCampo("tipo") ? "doacao-tipo-erro" : undefined}
            >
              {Object.entries(ROTULO_TIPO_DOACAO).map(([valor, rotulo]) => (
                <option key={valor} value={valor}>
                  {rotulo}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Data" htmlFor="doacao-data" required error={erroDoCampo("data")}>
            <Input
              id="doacao-data"
              name="data"
              type="date"
              defaultValue={dataPadrao}
              required
              aria-invalid={erroDoCampo("data") ? true : undefined}
              aria-describedby={erroDoCampo("data") ? "doacao-data-erro" : undefined}
            />
          </Field>

          <Field
            label="Doador"
            htmlFor="doacao-doador"
            required
            error={erroDoCampo("doador_nome")}
            className="sm:col-span-2"
          >
            <Input
              id="doacao-doador"
              name="doador_nome"
              defaultValue=""
              placeholder="Nome do doador ou da instituição"
              required
              aria-invalid={erroDoCampo("doador_nome") ? true : undefined}
              aria-describedby={erroDoCampo("doador_nome") ? "doacao-doador-erro" : undefined}
            />
          </Field>

          <Field label="Tipo do doador" htmlFor="doacao-doador-tipo" error={erroDoCampo("doador_tipo")}>
            <Select
              id="doacao-doador-tipo"
              name="doador_tipo"
              defaultValue="pessoa_fisica"
              aria-invalid={erroDoCampo("doador_tipo") ? true : undefined}
            >
              {Object.entries(ROTULO_DOADOR_TIPO).map(([valor, rotulo]) => (
                <option key={valor} value={valor}>
                  {rotulo}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Forma de recebimento" htmlFor="doacao-forma" error={erroDoCampo("forma")}>
            <Select
              id="doacao-forma"
              name="forma"
              defaultValue=""
              aria-invalid={erroDoCampo("forma") ? true : undefined}
            >
              <option value="">Não informada</option>
              {Object.entries(ROTULO_FORMA_PAGAMENTO).map(([valor, rotulo]) => (
                <option key={valor} value={valor}>
                  {rotulo}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Valor (R$)" htmlFor="doacao-valor" error={erroDoCampo("valor")}>
            <Input
              id="doacao-valor"
              name="valor"
              type="number"
              min="0"
              step="0.01"
              defaultValue="0"
              inputMode="decimal"
              aria-invalid={erroDoCampo("valor") ? true : undefined}
              aria-describedby={erroDoCampo("valor") ? "doacao-valor-erro" : undefined}
            />
          </Field>

          <Field label="Documento" htmlFor="doacao-documento" error={erroDoCampo("documento")}>
            <Input
              id="doacao-documento"
              name="documento"
              placeholder="CPF/CNPJ ou Recibo"
              aria-invalid={erroDoCampo("documento") ? true : undefined}
            />
          </Field>

          <Field label="Contato" htmlFor="doacao-contato" error={erroDoCampo("contato")}>
            <Input
              id="doacao-contato"
              name="contato"
              placeholder="E-mail ou telefone"
              aria-invalid={erroDoCampo("contato") ? true : undefined}
            />
          </Field>

          <Field label="Status" htmlFor="doacao-status" error={erroDoCampo("status")}>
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
            error={erroDoCampo("descricao")}
            className="sm:col-span-2"
            hint="Detalhe o item doado, a campanha ou a finalidade do recurso."
          >
            <Textarea
              id="doacao-descricao"
              name="descricao"
              placeholder="Ex.: 20 cestas básicas para as famílias atendidas"
              aria-invalid={erroDoCampo("descricao") ? true : undefined}
            />
          </Field>
        </div>
      )}
    </DialogoFormulario>
  );
}
