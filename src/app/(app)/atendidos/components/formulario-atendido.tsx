"use client";

import * as React from "react";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Label, Select, Textarea } from "@/components/ui/input";
import { atualizarAtendido, salvarAtendido } from "@/lib/acoes/pessoas";
import type { Atendido } from "@/lib/consultas/pessoas";
import { SEQUENCIAS, type ResultadoAcao } from "@/lib/validacao";
import {
  rotuloCondicaoExibido,
  rotuloSexoExibido,
  rotuloSituacaoExibido,
} from "@/components/comuns/rotulos";
import { prepararFormulario } from "@/lib/formularios";

export interface OpcaoResponsavel {
  id: number;
  nome: string;
}

/**
 * Formulario de cadastro/edicao de atendido.
 *
 * Os campos sao validados pela Server Action (zod); aqui apenas exibimos os
 * erros por campo devolvidos em `estado.campos`.
 */
export function FormularioAtendido({
  modo = "novo",
  atendido = null,
  responsaveis,
  onSucesso,
}: {
  modo?: "novo" | "editar";
  atendido?: Atendido | null;
  responsaveis: OpcaoResponsavel[];
  onSucesso?: (mensagem: string) => void;
}) {
  const acao = React.useCallback(
    async (estado: ResultadoAcao, formData: FormData): Promise<ResultadoAcao> => {
      const dados = prepararFormulario(formData);
      if (modo === "editar" && atendido) {
        return atualizarAtendido(atendido.id, estado, dados);
      }
      return salvarAtendido(estado, dados);
    },
    [modo, atendido],
  );

  const [estado, formAction, pending] = useActionState<ResultadoAcao, FormData>(acao, {
    ok: false,
    erro: "",
  });

  const avisou = React.useRef(false);
  React.useEffect(() => {
    if (!estado.ok) {
      avisou.current = false;
      return;
    }
    if (avisou.current) return;
    avisou.current = true;
    onSucesso?.(estado.mensagem ?? "Cadastro salvo.");
  }, [estado, onSucesso]);

  const erro = React.useCallback(
    (campo: string): string | undefined => (estado.ok ? undefined : estado.campos?.[campo]),
    [estado],
  );

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {estado.ok && estado.mensagem && (
        <p role="status" className="rounded-lg bg-success-bg px-3 py-2 text-sm font-semibold text-success">
          {estado.mensagem}
        </p>
      )}
      {!estado.ok && estado.erro && (
        <p role="alert" className="rounded-lg bg-danger-bg px-3 py-2 text-sm font-semibold text-danger">
          {estado.erro}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nome completo" htmlFor="nome" error={erro("nome")} required>
          <Input
            id="nome"
            name="nome"
            defaultValue={atendido?.nome ?? ""}
            autoComplete="name"
            aria-invalid={Boolean(erro("nome"))}
            aria-describedby={erro("nome") ? "nome-erro" : undefined}
            required
          />
        </Field>

        <Field label="Data de nascimento" htmlFor="data_nascimento" error={erro("data_nascimento")}>
          <Input
            id="data_nascimento"
            name="data_nascimento"
            type="date"
            defaultValue={atendido?.data_nascimento ?? ""}
            aria-invalid={Boolean(erro("data_nascimento"))}
            aria-describedby={erro("data_nascimento") ? "data_nascimento-erro" : undefined}
          />
        </Field>

        <Field label="Sexo" htmlFor="sexo" error={erro("sexo")}>
          <Select id="sexo" name="sexo" defaultValue={atendido?.sexo ?? "nao_informado"}>
            {SEQUENCIAS.sexo.map((valor) => (
              <option key={valor} value={valor}>
                {rotuloSexoExibido(valor)}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Condição" htmlFor="condicao" error={erro("condicao")}>
          <Select id="condicao" name="condicao" defaultValue={atendido?.condicao ?? "outra"}>
            {SEQUENCIAS.condicao.map((valor) => (
              <option key={valor} value={valor}>
                {rotuloCondicaoExibido(valor)}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="CID" htmlFor="cid" error={erro("cid")} hint="Código Internacional de Doenças (10 ou 11)">
          <Input id="cid" name="cid" defaultValue={atendido?.cid ?? ""} placeholder="Ex.: F84.0" />
        </Field>

        <Field label="Situação" htmlFor="situacao" error={erro("situacao")}>
          <Select id="situacao" name="situacao" defaultValue={atendido?.situacao ?? "ativo"}>
            {SEQUENCIAS.situacao.map((valor) => (
              <option key={valor} value={valor}>
                {rotuloSituacaoExibido(valor)}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Telefone" htmlFor="telefone" error={erro("telefone")}>
          <Input
            id="telefone"
            name="telefone"
            type="tel"
            defaultValue={atendido?.telefone ?? ""}
            placeholder="(43) 99999-9999"
            autoComplete="tel"
            aria-invalid={Boolean(erro("telefone"))}
            aria-describedby={erro("telefone") ? "telefone-erro" : undefined}
          />
        </Field>

        <Field label="E-mail" htmlFor="email" error={erro("email")}>
          <Input
            id="email"
            name="email"
            type="email"
            defaultValue={atendido?.email ?? ""}
            autoComplete="email"
            aria-invalid={Boolean(erro("email"))}
            aria-describedby={erro("email") ? "email-erro" : undefined}
          />
        </Field>

        <Field label="Endereço" htmlFor="endereco" error={erro("endereco")}>
          <Input id="endereco" name="endereco" defaultValue={atendido?.endereco ?? ""} />
        </Field>

        <Field label="Bairro" htmlFor="bairro" error={erro("bairro")}>
          <Input id="bairro" name="bairro" defaultValue={atendido?.bairro ?? ""} />
        </Field>

        <Field
          label="Responsável"
          htmlFor="responsavel_id"
          error={erro("responsavel_id")}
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

        <Field label="Observações" htmlFor="observacoes" error={erro("observacoes")}>
          <Textarea id="observacoes" name="observacoes" defaultValue={atendido?.observacoes ?? ""} />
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

      <div className="flex justify-end gap-3">
        <Button type="submit" loading={pending}>
          {modo === "editar" ? "Salvar alterações" : "Cadastrar atendido"}
        </Button>
      </div>
    </form>
  );
}
