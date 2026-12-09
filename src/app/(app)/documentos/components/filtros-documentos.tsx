"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Filter, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { ROTULO_ENTIDADE } from "../../atendidos/components/rotulos";

export interface ValoresFiltroDocumentos {
  q: string;
  entidadeTipo: string;
}

/** Barra de filtros do módulo de documentos. */
export function FiltrosDocumentos({
  valores,
  caminho = "/documentos",
}: {
  valores: ValoresFiltroDocumentos;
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

  const temFiltro = Boolean(valores.q) || (valores.entidadeTipo && valores.entidadeTipo !== "todos");

  return (
    <form
      onSubmit={aplicar}
      className="rounded-xl border border-line bg-surface p-4 shadow-xs"
      aria-label="Filtros de documentos"
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Buscar por título" htmlFor="filtro-documento-q">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-subtle"
              aria-hidden
            />
            <Input
              id="filtro-documento-q"
              name="q"
              type="search"
              defaultValue={valores.q}
              placeholder="Ex.: Termo de autorização"
              className="pl-9"
            />
          </div>
        </Field>

        <Field label="Tipo de entidade" htmlFor="filtro-entidade-tipo">
          <Select
            id="filtro-entidade-tipo"
            name="entidadeTipo"
            defaultValue={valores.entidadeTipo || "todos"}
          >
            <option value="todos">Todas as entidades</option>
            {Object.entries(ROTULO_ENTIDADE).map(([valor, rotulo]) => (
              <option key={valor} value={valor}>
                {rotulo}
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
