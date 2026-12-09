"use client";

import * as React from "react";
import { toast } from "sonner";
import { Trash } from "lucide-react";
import { excluirEvento } from "@/lib/acoes/comunicacao";
import { formatarData } from "@/lib/utils";
import {
  rotuloStatusAtendimento,
  rotuloTipoAtendimento,
  rotuloTipoEvento,
} from "@/lib/validacao";
import { Badge, type VarianteBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ItemAgenda } from "./tipos";

function varianteStatusAtendimento(status: string | null): VarianteBadge {
  if (status === "realizado") return "sucesso";
  if (status === "cancelado" || status === "faltou") return "perigo";
  return "neutro";
}

export function ListaAgenda({ itens }: { itens: ItemAgenda[] }) {
  const [pendente, iniciar] = React.useTransition();
  const [excluindo, setExcluindo] = React.useState<string | null>(null);

  async function excluir(item: ItemAgenda) {
    const confirmado = window.confirm(
      `Excluir o evento "${item.titulo}"? Esta ação não pode ser desfeita.`,
    );
    if (!confirmado) return;

    setExcluindo(item.chave);
    iniciar(async () => {
      const resultado = await excluirEvento(item.id);
      setExcluindo(null);
      if (resultado.ok) toast.success(resultado.mensagem ?? "Evento removido.");
      else toast.error(resultado.erro);
    });
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Data</TableHead>
          <TableHead>Título</TableHead>
          <TableHead>Origem</TableHead>
          <TableHead>Tipo</TableHead>
          <TableHead>Horário</TableHead>
          <TableHead>Local</TableHead>
          <TableHead>Responsável</TableHead>
          <TableHead className="text-right">Ações</TableHead>
        </TableRow>
      </TableHeader>

      <TableBody>
        {itens.length === 0 ? (
          <TableEmpty
            colSpan={8}
            title="Nenhum compromisso neste mês"
            description="Ajuste o filtro de tipo ou registre um novo evento para começar."
          />
        ) : (
          itens.map((item) => (
            <TableRow key={item.chave}>
              <TableCell className="whitespace-nowrap font-medium tabular">
                {formatarData(item.data)}
              </TableCell>
              <TableCell className="max-w-[260px]">
                <span className="line-clamp-2 font-semibold text-fg">{item.titulo}</span>
              </TableCell>
              <TableCell>
                <Badge variante={item.origem === "atendimento" ? "teal" : "marca"}>
                  {item.origem === "atendimento" ? "Atendimento" : "Evento"}
                </Badge>
              </TableCell>
              <TableCell className="whitespace-nowrap">
                {item.origem === "atendimento"
                  ? (rotuloTipoAtendimento[item.tipo] ?? item.tipo)
                  : (rotuloTipoEvento[item.tipo] ?? item.tipo)}
                {item.origem === "atendimento" && item.status ? (
                  <Badge
                    variante={varianteStatusAtendimento(item.status)}
                    className="ml-2"
                  >
                    {rotuloStatusAtendimento[item.status] ?? item.status}
                  </Badge>
                ) : null}
              </TableCell>
              <TableCell className="whitespace-nowrap tabular">
                {item.hora_inicio ? `${item.hora_inicio}${item.hora_fim ? ` – ${item.hora_fim}` : ""}` : "—"}
              </TableCell>
              <TableCell className="max-w-[180px] truncate">{item.local ?? "—"}</TableCell>
              <TableCell className="max-w-[180px] truncate">{item.detalhe ?? "—"}</TableCell>
              <TableCell className="text-right">
                {item.origem === "evento" ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Excluir o evento ${item.titulo}`}
                    title="Excluir evento"
                    disabled={pendente && excluindo === item.chave}
                    onClick={() => excluir(item)}
                  >
                    <Trash />
                  </Button>
                ) : (
                  <span className="text-xs text-fg-subtle">—</span>
                )}
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}
