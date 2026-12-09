"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Filter, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { SEQUENCIAS } from "@/lib/validacao";
import {
  rotuloStatusAtendimentoExibido,
  rotuloTipoAtendimentoExibido,
} from "../../atendidos/components/rotulos";

export interface ValoresFiltroAtendimentos {
  q: string;
  status: string;
  tipo: string;
  dataInicio: string;
  dataFim: string;
}

/** Barra de filtros da listagem de atendimentos. */
export function FiltrosAtendimentos({
  valores,
  caminho = "/atendimentos",
}: {
  valores: ValoresFiltroAtendimentos;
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

  const temFiltro = Boolean(
    valores.q || valores.status || valores.tipo || valores.dataInicio || valores.dataFim,
  );

  return (
    <form
      onSubmit={aplicar}
      className="rounded-xl border border-line bg-surface p-4 shadow-xs"
      aria-label="Filtros de atendimentos"
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <Field label="Buscar atendido" htmlFor="filtro-atendido" hint="Nome ou código do atendido">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-subtle"
              aria-hidden
            />
            <Input
              id="filtro-atendido"
              name="q"
              type="search"
              defaultValue={valores.q}
              placeholder="Ex.: Maria ou ATD-0001"
              className="pl-9"
            />
          </div>
        </Field>

        <Field label="Situação" htmlFor="filtro-status">
          <Select id="filtro-status" name="status" defaultValue={valores.status || "todos"}>
            <option value="todos">Todas as situações</option>
            {SEQUENCIAS.statusAtendimento.map((valor) => (
              <option key={valor} value={valor}>
                {rotuloStatusAtendimentoExibido(valor)}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Tipo" htmlFor="filtro-tipo">
          <Select id="filtro-tipo" name="tipo" defaultValue={valores.tipo || "todos"}>
            <option value="todos">Todos os tipos</option>
            {SEQUENCIAS.tipoAtendimento.map((valor) => (
              <option key={valor} value={valor}>
                {rotuloTipoAtendimentoExibido(valor)}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Período — início" htmlFor="filtro-data-inicio">
          <Input id="filtro-data-inicio" name="dataInicio" type="date" defaultValue={valores.dataInicio} />
        </Field>

        <Field label="Período — fim" htmlFor="filtro-data-fim">
          <Input id="filtro-data-fim" name="dataFim" type="date" defaultValue={valores.dataFim} />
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
