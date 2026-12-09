"use client";

import * as React from "react";
import { CheckCheck, Eraser, Search } from "lucide-react";
import { normalizar } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Label } from "@/components/ui/input";

export interface OpcaoResponsavel {
  id: number;
  nome: string;
  telefone: string;
  vinculo?: string | null;
}

export function SeletorDestinatarios({
  responsaveis,
  vinculos,
  selecionados,
  aoAlternar,
  aoSelecionarTodos,
  aoLimpar,
}: {
  responsaveis: OpcaoResponsavel[];
  vinculos: Record<string, string>;
  selecionados: number[];
  aoAlternar: (id: number, marcado: boolean) => void;
  aoSelecionarTodos: (ids: number[]) => void;
  aoLimpar: () => void;
}) {
  const [busca, setBusca] = React.useState("");

  const filtrados = React.useMemo(() => {
    const termo = normalizar(busca);
    if (!termo) return responsaveis;
    return responsaveis.filter(
      (responsavel) =>
        normalizar(responsavel.nome).includes(termo) ||
        normalizar(responsavel.telefone).includes(termo),
    );
  }, [busca, responsaveis]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-[220px] flex-1 space-y-1.5">
          <Label htmlFor="destinatarios-busca">Buscar responsável</Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-subtle"
              aria-hidden
            />
            <Input
              id="destinatarios-busca"
              type="search"
              className="pl-9"
              placeholder="Nome ou telefone"
              value={busca}
              onChange={(evento) => setBusca(evento.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => aoSelecionarTodos(filtrados.map((item) => item.id))}
            disabled={filtrados.length === 0}
          >
            <CheckCheck />
            Selecionar todos
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={aoLimpar}
            disabled={selecionados.length === 0}
          >
            <Eraser />
            Limpar
          </Button>
        </div>
      </div>

      <p className="text-xs font-semibold text-fg-muted" aria-live="polite">
        {selecionados.length} de {responsaveis.length} responsável(is) selecionado(s)
      </p>

      <div className="max-h-64 overflow-y-auto rounded-xl border border-line">
        {filtrados.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-fg-muted">
            Nenhum responsável encontrado para a busca informada.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {filtrados.map((responsavel) => {
              const marcado = selecionados.includes(responsavel.id);
              const atendido = vinculos[String(responsavel.id)];
              return (
                <li key={responsavel.id} className="flex items-start gap-3 px-3 py-2.5">
                  <Checkbox
                    id={`destinatario-${responsavel.id}`}
                    name={`destinatario_${responsavel.id}`}
                    value="on"
                    checked={marcado}
                    onChange={(evento) => aoAlternar(responsavel.id, evento.target.checked)}
                    className="mt-1"
                  />
                  <Label
                    htmlFor={`destinatario-${responsavel.id}`}
                    className="flex-1 cursor-pointer font-normal"
                  >
                    <span className="block text-sm font-semibold text-fg">{responsavel.nome}</span>
                    <span className="block text-xs text-fg-muted">
                      {responsavel.telefone}
                      {atendido ? ` · Atendido: ${atendido}` : ""}
                    </span>
                  </Label>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
