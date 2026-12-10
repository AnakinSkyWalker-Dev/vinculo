"use client";

import { Plus, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DialogoFormulario } from "@/components/ui/dialogo-formulario";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { registrarAvaliacao, salvarLinhaBase } from "@/lib/acoes/indicadores";
import { CHAVES_INDICADOR, ROTULO_INDICADOR, UNIDADE_INDICADOR } from "@/lib/validacao";

export function FormularioLinhaBase() {
  return (
    <DialogoFormulario
      trigger={
        <Button>
          <Plus aria-hidden />
          Registrar linha de base
        </Button>
      }
      titulo="Registrar linha de base"
      descricao="Registre a medição inicial (antes do piloto) para permitir a comparação de qualidade proposta no projeto."
      acao={salvarLinhaBase}
      rotuloEnviar="Salvar medição"
      mensagemSucesso="Linha de base registrada."
    >
      {({ erroDoCampo }) => (
        <>
          <Field label="Indicador" htmlFor="chave" required error={erroDoCampo("chave")}>
            <Select id="chave" name="chave" required defaultValue="">
              <option value="" disabled>
                Selecione um indicador
              </option>
              {CHAVES_INDICADOR.map((chave) => (
                <option key={chave} value={chave}>
                  {ROTULO_INDICADOR[chave]} ({UNIDADE_INDICADOR[chave]})
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Valor medido" htmlFor="valor" required error={erroDoCampo("valor")}>
            <Input
              id="valor"
              name="valor"
              type="number"
              step="0.01"
              required
              placeholder="0"
              aria-invalid={erroDoCampo("valor") ? true : undefined}
              aria-describedby={erroDoCampo("valor") ? "valor-erro" : undefined}
            />
          </Field>

          <Field
            label="Período"
            htmlFor="periodo"
            hint="Ex.: Antes do piloto — março/2026"
            error={erroDoCampo("periodo")}
          >
            <Input id="periodo" name="periodo" placeholder="Antes do piloto" />
          </Field>
        </>
      )}
    </DialogoFormulario>
  );
}

/** Formulário de avaliação de satisfação (escala de 1 a 5). */
export function FormularioAvaliacao() {
  return (
    <DialogoFormulario
      trigger={
        <Button variant="secondary">
          <Star aria-hidden />
          Avaliar o sistema
        </Button>
      }
      titulo="Avaliar o sistema"
      descricao="Sua opinião alimenta o indicador de satisfação da equipe."
      tamanho="sm"
      acao={registrarAvaliacao}
      rotuloEnviar="Enviar avaliação"
      mensagemSucesso="Avaliação registrada."
    >
      {({ erroDoCampo }) => (
        <>
          <Field label="Nota (1 a 5)" htmlFor="escala" required error={erroDoCampo("escala")}>
            <Select id="escala" name="escala" required defaultValue="">
              <option value="" disabled>
                Selecione
              </option>
              <option value="1">1 — muito ruim</option>
              <option value="2">2 — ruim</option>
              <option value="3">3 — regular</option>
              <option value="4">4 — bom</option>
              <option value="5">5 — excelente</option>
            </Select>
          </Field>

          <Field label="Comentário" htmlFor="comentario" error={erroDoCampo("comentario")}>
            <Textarea
              id="comentario"
              name="comentario"
              placeholder="O que funcionou bem? O que pode melhorar?"
            />
          </Field>
        </>
      )}
    </DialogoFormulario>
  );
}
