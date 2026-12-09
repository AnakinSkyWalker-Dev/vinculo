"use client";

import * as React from "react";
import { useActionState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { salvarLinhaBase } from "@/lib/acoes/indicadores";
import type { ResultadoAcao } from "@/lib/validacao";

const CHAVES = [
  { chave: "percentual_registros_completos", rotulo: "Registros completos (%)" },
  { chave: "tempo_medio_busca_minutos", rotulo: "Tempo médio para localizar informação (min)" },
  { chave: "duplicidades_erros", rotulo: "Duplicidades e erros" },
  { chave: "percentual_despesas_doacoes_registradas", rotulo: "Despesas e doações registradas (%)" },
  { chave: "tempo_resposta_familias_horas", rotulo: "Tempo de resposta às famílias (h)" },
  { chave: "avisos_enviados", rotulo: "Avisos enviados" },
  { chave: "participacao_treinamento", rotulo: "Participação no treinamento (%)" },
  { chave: "satisfacao_equipe", rotulo: "Satisfação da equipe (1 a 5)" },
] as const;

export function FormularioLinhaBase() {
  const [aberto, setAberto] = React.useState(false);
  const [estado, formAction, pending] = useActionState(
    async (prev: ResultadoAcao, formData: FormData) => {
      const resultado = await salvarLinhaBase(prev, formData);
      if (resultado.ok) {
        toast.success(resultado.mensagem ?? "Linha de base registrada.");
        setAberto(false);
      }
      return resultado;
    },
    { ok: false, erro: "" } as ResultadoAcao,
  );

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>
        <Button>
          <PlusIcon /> Registrar linha de base
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registrar linha de base</DialogTitle>
          <DialogDescription>
            Registre a medição inicial (antes do piloto) para permitir a comparação de qualidade
            proposta no projeto.
          </DialogDescription>
        </DialogHeader>
        <form action={formAction}>
          <div className="space-y-4">
            <Field label="Indicador" htmlFor="chave" required>
              <Select id="chave" name="chave" required defaultValue="">
                <option value="" disabled>
                  Selecione um indicador
                </option>
                {CHAVES.map((item) => (
                  <option key={item.chave} value={item.chave}>
                    {item.rotulo}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Valor medido" htmlFor="valor" required>
              <Input
                id="valor"
                name="valor"
                type="number"
                step="0.01"
                required
                placeholder="0"
                aria-invalid={estado && !estado.ok && estado.campos?.valor ? true : undefined}
              />
            </Field>

            <Field
              label="Período"
              htmlFor="periodo"
              hint="Ex.: Antes do piloto — março/2026"
            >
              <Input id="periodo" name="periodo" placeholder="Antes do piloto" />
            </Field>

            {estado && !estado.ok && (
              <p role="alert" className="rounded-lg border border-danger/30 bg-danger-bg px-3 py-2 text-sm font-medium text-danger">
                {estado.erro}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={pending}>
              Salvar medição
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
      <path d="M12 5v14M5 12h14" strokeLinecap="round" />
    </svg>
  );
}

/** Formulário de avaliação de satisfação (escala de 1 a 5). */
export function FormularioAvaliacao() {
  const [aberto, setAberto] = React.useState(false);
  const [estado, formAction, pending] = useActionState(
    async (prev: ResultadoAcao, formData: FormData) => {
      const { registrarAvaliacao } = await import("@/lib/acoes/indicadores");
      const resultado = await registrarAvaliacao(prev, formData);
      if (resultado.ok) {
        toast.success(resultado.mensagem ?? "Avaliação registrada.");
        setAberto(false);
      }
      return resultado;
    },
    { ok: false, erro: "" } as ResultadoAcao,
  );

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>
        <Button variant="secondary">
          <StarIcon /> Avaliar o sistema
        </Button>
      </DialogTrigger>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>Avaliar o sistema</DialogTitle>
          <DialogDescription>
            Sua opinião alimenta o indicador de satisfação da equipe.
          </DialogDescription>
        </DialogHeader>
        <form action={formAction}>
          <div className="space-y-4">
            <Field label="Nota (1 a 5)" htmlFor="escala" required>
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

            <Field label="Comentário" htmlFor="comentario">
              <Textarea
                id="comentario"
                name="comentario"
                placeholder="O que funcionou bem? O que pode melhorar?"
              />
            </Field>

            {estado && !estado.ok && (
              <p role="alert" className="rounded-lg border border-danger/30 bg-danger-bg px-3 py-2 text-sm font-medium text-danger">
                {estado.erro}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={pending}>
              Enviar avaliação
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function StarIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path
        d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
        strokeLinejoin="round"
      />
    </svg>
  );
}
