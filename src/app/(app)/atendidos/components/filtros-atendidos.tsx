"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Filter, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { SEQUENCIAS } from "@/lib/validacao";
import { rotuloCondicaoExibido, rotuloSituacaoExibido } from "@/components/comuns/rotulos";
import type { OpcaoResponsavel } from "./formulario-atendido";

export interface ValoresFiltroAtendidos {
  q: string;
  situacao: string;
  condicao: string;
  responsavel: string;
}

/** Barra de filtros da listagem de atendidos (envio por GET na URL). */
export function FiltrosAtendidos({
  valores,
  responsaveis,
  caminho = "/atendidos",
}: {
  valores: ValoresFiltroAtendidos;
  responsaveis: OpcaoResponsavel[];
  caminho?: string;
}) {
  const router = useRouter();

  function aplicar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    const params = new URLSearchParams();
    for (const [chave, valor] of dados.entries()) {
      const texto = String(valor).trim();
      if (!texto || texto === "todos") continue;
      params.set(chave, texto);
    }
    const query = params.toString();
    router.push(query ? `${caminho}?${query}` : caminho);
  }

  const temFiltro = Boolean(valores.q || valores.situacao || valores.condicao || valores.responsavel);

  return (
    <form
      onSubmit={aplicar}
      className="rounded-xl border border-line bg-surface p-4 shadow-xs"
      aria-label="Filtros de atendidos"
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Field label="Buscar" htmlFor="filtro-q" hint="Nome, código, CID ou bairro">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-subtle"
              aria-hidden
            />
            <Input
              id="filtro-q"
              name="q"
              type="search"
              defaultValue={valores.q}
              placeholder="Ex.: Maria ou ATD-0001"
              className="pl-9"
            />
          </div>
        </Field>

        <Field label="Situação" htmlFor="filtro-situacao">
          <Select id="filtro-situacao" name="situacao" defaultValue={valores.situacao || "todos"}>
            <option value="todos">Todas as situações</option>
            {SEQUENCIAS.situacao.map((valor) => (
              <option key={valor} value={valor}>
                {rotuloSituacaoExibido(valor)}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Condição" htmlFor="filtro-condicao">
          <Select id="filtro-condicao" name="condicao" defaultValue={valores.condicao || "todos"}>
            <option value="todos">Todas as condições</option>
            {SEQUENCIAS.condicao.map((valor) => (
              <option key={valor} value={valor}>
                {rotuloCondicaoExibido(valor)}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Responsável" htmlFor="filtro-responsavel">
          <Select
            id="filtro-responsavel"
            name="responsavel"
            defaultValue={valores.responsavel || "todos"}
          >
            <option value="todos">Todos os responsáveis</option>
            {responsaveis.map((responsavel) => (
              <option key={responsavel.id} value={String(responsavel.id)}>
                {responsavel.nome}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button type="submit" variant="secondary" size="sm">
          <Filter className="size-4" /> Filtrar
        </Button>
        {temFiltro && (
          <Button type="button" variant="ghost" size="sm" onClick={() => router.push(caminho)}>
            <X className="size-4" /> Limpar filtros
          </Button>
        )}
      </div>
    </form>
  );
}
