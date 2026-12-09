"use client";

import * as React from "react";
import { toast } from "sonner";
import { ChevronDown, ChevronRight, Send, Trash } from "lucide-react";
import { atualizarStatusComunicacao, excluirComunicacao } from "@/lib/acoes/comunicacao";
import { formatarData, formatarDataHora } from "@/lib/utils";
import {
  rotuloCanal,
  rotuloStatusComunicacao,
  rotuloStatusDestinatario,
  rotuloTipoComunicacao,
} from "@/lib/validacao";
import type { Comunicacao, Destinatario } from "@/lib/consultas/comunicacao";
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

function varianteStatus(status: string): VarianteBadge {
  if (status === "enviado") return "sucesso";
  if (status === "rascunho") return "atencao";
  return "neutro";
}

function varianteCanal(canal: string): VarianteBadge {
  if (canal === "whatsapp") return "teal";
  if (canal === "email") return "info";
  if (canal === "sms") return "ambar";
  return "neutro";
}

function varianteDestinatario(status: string): VarianteBadge {
  if (status === "falhou") return "perigo";
  if (status === "pendente") return "neutro";
  return "sucesso";
}

export function TabelaComunicacoes({
  comunicacoes,
  destinatarios,
}: {
  comunicacoes: Comunicacao[];
  destinatarios: Record<string, Destinatario[]>;
}) {
  const [aberta, setAberta] = React.useState<number | null>(null);
  const [pendente, iniciar] = React.useTransition();

  async function enviar(comunicacao: Comunicacao) {
    iniciar(async () => {
      const resultado = await atualizarStatusComunicacao(comunicacao.id, "enviado");
      if (resultado.ok) toast.success(resultado.mensagem ?? "Comunicação enviada.");
      else toast.error(resultado.erro);
    });
  }

  async function excluir(comunicacao: Comunicacao) {
    const confirmado = window.confirm(
      `Excluir a comunicação "${comunicacao.titulo}"? Esta ação não pode ser desfeita.`,
    );
    if (!confirmado) return;

    iniciar(async () => {
      const resultado = await excluirComunicacao(comunicacao.id);
      if (resultado.ok) toast.success(resultado.mensagem ?? "Comunicação removida.");
      else toast.error(resultado.erro);
    });
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Título</TableHead>
          <TableHead>Tipo</TableHead>
          <TableHead>Canal</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Destinatários</TableHead>
          <TableHead>Enviados</TableHead>
          <TableHead>Respondidos</TableHead>
          <TableHead>Data de envio</TableHead>
          <TableHead className="text-right">Ações</TableHead>
        </TableRow>
      </TableHeader>

      <TableBody>
        {comunicacoes.length === 0 ? (
          <TableEmpty
            colSpan={9}
            title="Nenhuma comunicação registrada"
            description="Crie avisos, lembretes e cobranças para as famílias pelo canal WhatsApp, e-mail, SMS ou presencial."
          />
        ) : (
          comunicacoes.map((comunicacao) => {
            const lista = destinatarios[String(comunicacao.id)] ?? [];
            const expandida = aberta === comunicacao.id;
            const total = comunicacao.total_destinatarios ?? 0;
            const enviados = comunicacao.enviados ?? 0;
            const respondidos = comunicacao.respondidos ?? 0;

            return (
              <React.Fragment key={comunicacao.id}>
                <TableRow>
                  <TableCell className="max-w-[260px]">
                    <span className="line-clamp-2 font-semibold text-fg">{comunicacao.titulo}</span>
                    <span className="mt-0.5 block text-xs text-fg-subtle">
                      Criada em {formatarData(comunicacao.criado_em)}
                    </span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <Badge variante="neutro">
                      {rotuloTipoComunicacao[comunicacao.tipo] ?? comunicacao.tipo}
                    </Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <Badge variante={varianteCanal(comunicacao.canal)}>
                      {rotuloCanal[comunicacao.canal] ?? comunicacao.canal}
                    </Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <Badge variante={varianteStatus(comunicacao.status)}>
                      {rotuloStatusComunicacao[comunicacao.status] ?? comunicacao.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap tabular">
                    <span aria-hidden>{enviados}/{total}</span>
                    <span className="sr-only">
                      {enviados} de {total} destinatários notificados
                    </span>
                  </TableCell>
                  <TableCell className="tabular">{enviados}</TableCell>
                  <TableCell className="tabular">{respondidos}</TableCell>
                  <TableCell className="whitespace-nowrap tabular">
                    {formatarData(comunicacao.data_envio)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-expanded={expandida}
                        aria-label={`Acompanhar entrega de ${comunicacao.titulo}`}
                        title="Acompanhar entrega"
                        onClick={() => setAberta(expandida ? null : comunicacao.id)}
                      >
                        {expandida ? <ChevronDown /> : <ChevronRight />}
                      </Button>
                      {comunicacao.status !== "enviado" ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Enviar ${comunicacao.titulo}`}
                          title="Enviar agora"
                          disabled={pendente}
                          onClick={() => enviar(comunicacao)}
                        >
                          <Send />
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Excluir ${comunicacao.titulo}`}
                        title="Excluir comunicação"
                        disabled={pendente}
                        onClick={() => excluir(comunicacao)}
                      >
                        <Trash />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>

                {expandida ? (
                  <TableRow className="bg-surface-muted/40 hover:bg-surface-muted/40">
                    <TableCell colSpan={9}>
                      <h3 className="text-xs font-bold uppercase tracking-wide text-fg-subtle">
                        Acompanhamento de entrega
                      </h3>
                      {lista.length === 0 ? (
                        <p className="mt-2 text-sm text-fg-muted">
                          Esta comunicação ainda não possui destinatários registrados.
                        </p>
                      ) : (
                        <ul className="mt-2 space-y-1.5">
                          {lista.map((destinatario) => (
                            <li
                              key={destinatario.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-2"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-fg">
                                  {destinatario.responsavel_nome ?? `Responsável ${destinatario.responsavel_id}`}
                                </p>
                                <p className="truncate text-xs text-fg-muted">
                                  {destinatario.responsavel_telefone ?? "sem telefone"}
                                  {destinatario.nome_atendido ? ` · ${destinatario.nome_atendido}` : ""}
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-fg-muted">
                                <span className="whitespace-nowrap">
                                  Enviado: {formatarDataHora(destinatario.enviado_em)}
                                </span>
                                <span className="whitespace-nowrap">
                                  Lido: {formatarDataHora(destinatario.lido_em)}
                                </span>
                                <span className="whitespace-nowrap">
                                  Respondido: {formatarDataHora(destinatario.respondido_em)}
                                </span>
                                <Badge variante={varianteDestinatario(destinatario.status)}>
                                  {rotuloStatusDestinatario[destinatario.status] ?? destinatario.status}
                                </Badge>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </TableCell>
                  </TableRow>
                ) : null}
              </React.Fragment>
            );
          })
        )}
      </TableBody>
    </Table>
  );
}
