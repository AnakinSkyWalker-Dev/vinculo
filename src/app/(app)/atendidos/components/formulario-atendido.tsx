"use client";

import { Checkbox, Field, Input, Label, Select, Textarea } from "@/components/ui/input";
import type { Atendido } from "@/lib/consultas/pessoas";
import { SEQUENCIAS } from "@/lib/validacao";
import {
  rotuloCondicaoExibido,
  rotuloSexoExibido,
  rotuloSituacaoExibido,
} from "@/components/comuns/rotulos";

export interface OpcaoResponsavel {
  id: number;
  nome: string;
}

/**
 * Campos do cadastro/edicao de atendido.
 *
 * Sao apenas os campos: quem embrulha, aciona a Server Action e exibe os
 * erros por campo e o `DialogoFormulario` (ou outra tela que precise dos
 * mesmos campos). Os valores sao validados pela Server Action (zod).
 */
export function CamposAtendido({
  atendido = null,
  responsaveis,
  erroDoCampo,
}: {
  atendido?: Atendido | null;
  responsaveis: OpcaoResponsavel[];
  /** Erro de um campo especifico (ou `undefined`). */
  erroDoCampo: (campo: string) => string | undefined;
}) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nome completo" htmlFor="nome" error={erroDoCampo("nome")} required>
          <Input
            id="nome"
            name="nome"
            defaultValue={atendido?.nome ?? ""}
            autoComplete="name"
            aria-invalid={Boolean(erroDoCampo("nome"))}
            aria-describedby={erroDoCampo("nome") ? "nome-erro" : undefined}
            required
          />
        </Field>

        <Field
          label="Data de nascimento"
          htmlFor="data_nascimento"
          error={erroDoCampo("data_nascimento")}
        >
          <Input
            id="data_nascimento"
            name="data_nascimento"
            type="date"
            defaultValue={atendido?.data_nascimento ?? ""}
            aria-invalid={Boolean(erroDoCampo("data_nascimento"))}
            aria-describedby={erroDoCampo("data_nascimento") ? "data_nascimento-erro" : undefined}
          />
        </Field>

        <Field label="Sexo" htmlFor="sexo" error={erroDoCampo("sexo")}>
          <Select id="sexo" name="sexo" defaultValue={atendido?.sexo ?? "nao_informado"}>
            {SEQUENCIAS.sexo.map((valor) => (
              <option key={valor} value={valor}>
                {rotuloSexoExibido(valor)}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Condição" htmlFor="condicao" error={erroDoCampo("condicao")}>
          <Select id="condicao" name="condicao" defaultValue={atendido?.condicao ?? "outra"}>
            {SEQUENCIAS.condicao.map((valor) => (
              <option key={valor} value={valor}>
                {rotuloCondicaoExibido(valor)}
              </option>
            ))}
          </Select>
        </Field>

        <Field
          label="CID"
          htmlFor="cid"
          error={erroDoCampo("cid")}
          hint="Código Internacional de Doenças (10 ou 11)"
        >
          <Input id="cid" name="cid" defaultValue={atendido?.cid ?? ""} placeholder="Ex.: F84.0" />
        </Field>

        <Field label="Situação" htmlFor="situacao" error={erroDoCampo("situacao")}>
          <Select id="situacao" name="situacao" defaultValue={atendido?.situacao ?? "ativo"}>
            {SEQUENCIAS.situacao.map((valor) => (
              <option key={valor} value={valor}>
                {rotuloSituacaoExibido(valor)}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Telefone" htmlFor="telefone" error={erroDoCampo("telefone")}>
          <Input
            id="telefone"
            name="telefone"
            type="tel"
            defaultValue={atendido?.telefone ?? ""}
            placeholder="(43) 99999-9999"
            autoComplete="tel"
            aria-invalid={Boolean(erroDoCampo("telefone"))}
            aria-describedby={erroDoCampo("telefone") ? "telefone-erro" : undefined}
          />
        </Field>

        <Field label="E-mail" htmlFor="email" error={erroDoCampo("email")}>
          <Input
            id="email"
            name="email"
            type="email"
            defaultValue={atendido?.email ?? ""}
            autoComplete="email"
            aria-invalid={Boolean(erroDoCampo("email"))}
            aria-describedby={erroDoCampo("email") ? "email-erro" : undefined}
          />
        </Field>

        <Field label="Endereço" htmlFor="endereco" error={erroDoCampo("endereco")}>
          <Input id="endereco" name="endereco" defaultValue={atendido?.endereco ?? ""} />
        </Field>

        <Field label="Bairro" htmlFor="bairro" error={erroDoCampo("bairro")}>
          <Input id="bairro" name="bairro" defaultValue={atendido?.bairro ?? ""} />
        </Field>

        <Field
          label="Responsável"
          htmlFor="responsavel_id"
          error={erroDoCampo("responsavel_id")}
          hint="Selecione o responsável legal ou de contato"
        >
          <Select
            id="responsavel_id"
            name="responsavel_id"
            defaultValue={atendido?.responsavel_id ? String(atendido.responsavel_id) : ""}
          >
            <option value="">Não informado</option>
            {responsaveis.map((responsavel) => (
              <option key={responsavel.id} value={responsavel.id}>
                {responsavel.nome}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Observações" htmlFor="observacoes" error={erroDoCampo("observacoes")}>
          <Textarea
            id="observacoes"
            name="observacoes"
            defaultValue={atendido?.observacoes ?? ""}
          />
        </Field>
      </div>

      <fieldset className="space-y-3 rounded-xl border border-line bg-surface-muted/50 p-4">
        <legend className="px-1 text-xs font-bold uppercase tracking-wide text-fg-subtle">
          Consentimentos
        </legend>

        <div className="flex items-start gap-2">
          <Checkbox
            id="consentimento_lgpd"
            name="consentimento_lgpd"
            value="true"
            defaultChecked={Boolean(atendido?.consentimento_lgpd)}
            className="mt-0.5"
          />
          <Label htmlFor="consentimento_lgpd" className="font-medium leading-snug">
            Autorizo o tratamento dos dados pessoais deste atendimento (LGPD)
          </Label>
        </div>

        <div className="flex items-start gap-2">
          <Checkbox
            id="consentimento_imagem"
            name="consentimento_imagem"
            value="true"
            defaultChecked={Boolean(atendido?.consentimento_imagem)}
            className="mt-0.5"
          />
          <Label htmlFor="consentimento_imagem" className="font-medium leading-snug">
            Autorizo a uso de imagem e material fotográfico
          </Label>
        </div>
      </fieldset>
    </>
  );
}
