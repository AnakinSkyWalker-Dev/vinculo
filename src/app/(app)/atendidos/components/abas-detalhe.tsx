"use client";

import * as React from "react";
import * as Tabs from "@radix-ui/react-tabs";
import Link from "next/link";
import { CalendarDays, FileText, MessageCircle, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Atendimento, Atendido, Documento, Responsavel } from "@/lib/consultas/pessoas";
import { calcularIdade, formatarData, linkWhatsApp } from "@/lib/utils";
import { rotuloSexoExibido, rotuloVinculoExibido } from "@/components/comuns/rotulos";
import { BadgeCondicao, BadgeSituacao, BadgeStatusAtendimento, BadgeTipoAtendimento } from "@/components/comuns/badges";
import { BotaoImprimir } from "./botao-imprimir";
import { CopiarTelefone } from "./copiar-telefone";
import { DialogoAtendido } from "./dialogo-atendido";
import { DialogoAtendimento, type OpcaoAtendido } from "@/components/comuns/dialogo-atendimento";
import type { OpcaoResponsavel } from "./formulario-atendido";

const ABAS = [
  { valor: "visao", rotulo: "Visão geral" },
  { valor: "atendimentos", rotulo: "Atendimentos" },
  { valor: "responsavel", rotulo: "Responsável" },
  { valor: "documentos", rotulo: "Documentos" },
];

/** Abas da ficha do atendido (Radix Tabs). */
export function AbasDetalhe({
  atendido,
  atendimentos,
  responsavel,
  documentos,
  responsaveis,
  atendidos,
  dataPadrao,
}: {
  atendido: Atendido;
  atendimentos: Atendimento[];
  responsavel?: Responsavel;
  documentos: Documento[];
  responsaveis: OpcaoResponsavel[];
  atendidos: OpcaoAtendido[];
  dataPadrao: string;
}) {
  const idade = calcularIdade(atendido.data_nascimento);

  return (
    <Tabs.Root defaultValue="visao" className="space-y-4">
      <Tabs.List
        aria-label="Seções do cadastro do atendido"
        className="flex flex-wrap gap-1 rounded-xl border border-line bg-surface p-1 shadow-xs"
      >
        {ABAS.map((aba) => (
          <Tabs.Trigger
            key={aba.valor}
            value={aba.valor}
            className="rounded-lg px-3 py-2 text-sm font-semibold text-fg-muted transition-colors hover:bg-surface-muted hover:text-fg data-[state=active]:bg-brand-600 data-[state=active]:text-white"
          >
            {aba.rotulo}
          </Tabs.Trigger>
        ))}
      </Tabs.List>

      {/* --------------------------- Visao geral --------------------------- */}
      <Tabs.Content value="visao" className="focus-visible:outline-none">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Dados cadastrais</CardTitle>
              <CardDescription>
                Informações administrativas mantidas pela secretaria da APAE.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <DialogoAtendido modo="editar" atendido={atendido} responsaveis={responsaveis} />
              <BotaoImprimir />
            </div>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <Dado rotulo="Código" valor={atendido.codigo} />
              <Dado rotulo="Nome" valor={atendido.nome} />
              <Dado
                rotulo="Data de nascimento"
                valor={
                  atendido.data_nascimento
                    ? `${formatarData(atendido.data_nascimento)}${
                        idade !== null ? ` (${idade} anos)` : ""
                      }`
                    : "Não informado"
                }
              />
              <Dado rotulo="Sexo" valor={rotuloSexoExibido(atendido.sexo)} />
              <Dado rotulo="Condição" valor={<BadgeCondicao condicao={atendido.condicao} />} />
              <Dado rotulo="CID" valor={atendido.cid || "Não informado"} />
              <Dado rotulo="Situação" valor={<BadgeSituacao situacao={atendido.situacao} />} />
              <Dado
                rotulo="Endereço"
                valor={[
                  atendido.endereco,
                  atendido.bairro,
                  `${atendido.municipio} — ${atendido.uf}`,
                ]
                  .filter(Boolean)
                  .join(", ") || "Não informado"}
              />
              <Dado rotulo="Telefone" valor={atendido.telefone || "Não informado"} />
              <Dado rotulo="E-mail" valor={atendido.email || "Não informado"} />
              <Dado
                rotulo="Atendimentos"
                valor={`${atendido.total_atendimentos ?? atendimentos.length} registro(s)`}
              />
              <Dado rotulo="Último atendimento" valor={formatarData(atendido.ultimo_atendimento)} />
              <Dado
                rotulo="Cadastrado em"
                valor={formatarData(atendido.criado_em.slice(0, 10))}
              />
            </dl>

            <div className="mt-5 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-fg">Observações</h3>
                <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-fg-muted">
                  {atendido.observacoes || "Nenhuma observação registrada."}
                </p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-fg">Consentimentos</h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Badge variante={atendido.consentimento_lgpd ? "sucesso" : "atencao"}>
                    LGPD: {atendido.consentimento_lgpd ? "Concedido" : "Não concedido"}
                  </Badge>
                  <Badge variante={atendido.consentimento_imagem ? "sucesso" : "atencao"}>
                    Imagem: {atendido.consentimento_imagem ? "Concedido" : "Não concedido"}
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </Tabs.Content>

      {/* --------------------------- Atendimentos --------------------------- */}
      <Tabs.Content value="atendimentos" className="focus-visible:outline-none">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Histórico de atendimentos</CardTitle>
              <CardDescription>
                {atendimentos.length} registro(s) vinculado(s) a este cadastro.
              </CardDescription>
            </div>
            <DialogoAtendimento
              atendidos={atendidos}
              atendidoId={atendido.id}
              dataPadrao={dataPadrao}
            />
          </CardHeader>
          <CardContent className="p-0">
            {atendimentos.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={CalendarDays}
                  title="Nenhum atendimento registrado"
                  description="Registre o primeiro atendimento para manter o histórico da evolução do atendido."
                />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Tipo</TableHead>
                    <TableHead scope="col">Data</TableHead>
                    <TableHead scope="col">Horário</TableHead>
                    <TableHead scope="col">Situação</TableHead>
                    <TableHead scope="col">Profissional</TableHead>
                    <TableHead scope="col">Descrição</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {atendimentos.map((atendimento) => (
                    <TableRow key={atendimento.id}>
                      <TableCell>
                        <BadgeTipoAtendimento tipo={atendimento.tipo} />
                      </TableCell>
                      <TableCell className="tabular">{formatarData(atendimento.data)}</TableCell>
                      <TableCell className="tabular">
                        {atendimento.hora_inicio ?? "—"}
                        {atendimento.hora_fim ? ` – ${atendimento.hora_fim}` : ""}
                      </TableCell>
                      <TableCell>
                        <BadgeStatusAtendimento status={atendimento.status} />
                      </TableCell>
                      <TableCell>{atendimento.usuario_nome || "Não informado"}</TableCell>
                      <TableCell className="max-w-xs">
                        <span className="line-clamp-2 text-sm text-fg-muted">
                          {atendimento.descricao || "—"}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </Tabs.Content>

      {/* --------------------------- Responsavel --------------------------- */}
      <Tabs.Content value="responsavel" className="focus-visible:outline-none">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Responsável</CardTitle>
              <CardDescription>
                Contato responsável pelo acompanhamento do atendimento.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {!responsavel ? (
              <EmptyState
                icon={UserRound}
                title="Nenhum responsável vinculado"
                description="Edite o cadastro para vincular o responsável legal ou de contato."
              />
            ) : (
              <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                <Dado rotulo="Nome" valor={responsavel.nome} />
                <Dado rotulo="Vínculo" valor={rotuloVinculoExibido(responsavel.vinculo)} />
                <Dado
                  rotulo="Telefone"
                  valor={
                    <span className="inline-flex flex-wrap items-center gap-2">
                      <a
                        href={linkWhatsApp(
                          responsavel.telefone,
                          `Olá, ${responsavel.nome}! Falamos da APAE de Manoel Ribas sobre o atendimento de ${atendido.nome}.`,
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-semibold text-brand-700 hover:underline dark:text-brand-300"
                      >
                        <MessageCircle className="size-4" aria-hidden />
                        {responsavel.telefone}
                        <span className="sr-only"> (abrir conversa no WhatsApp)</span>
                      </a>
                      <CopiarTelefone telefone={responsavel.telefone} />
                    </span>
                  }
                />
                <Dado rotulo="E-mail" valor={responsavel.email || "Não informado"} />
                <Dado rotulo="CPF" valor={responsavel.cpf || "Não informado"} />
                <Dado rotulo="Endereço" valor={responsavel.endereco || "Não informado"} />
              </dl>
            )}
          </CardContent>
        </Card>
      </Tabs.Content>

      {/* --------------------------- Documentos ---------------------------- */}
      <Tabs.Content value="documentos" className="focus-visible:outline-none">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Documentos vinculados</CardTitle>
              <CardDescription>
                Referências a documentos registrados para este atendimento. Os arquivos ficam no
                repositório oficial da instituição.
              </CardDescription>
            </div>
            <Button asChild variant="secondary" size="sm">
              <Link href="/documentos?entidadeTipo=atendido">
                <FileText className="size-4" /> Ver módulo de documentos
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            {documentos.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={FileText}
                  title="Nenhum documento vinculado"
                  description="Registre a referência de documentos no módulo de documentos da instituição."
                />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Título</TableHead>
                    <TableHead scope="col">Tipo</TableHead>
                    <TableHead scope="col">Arquivo</TableHead>
                    <TableHead scope="col">Registrado por</TableHead>
                    <TableHead scope="col">Data</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {documentos.map((documento) => (
                    <TableRow key={documento.id}>
                      <TableCell className="font-semibold text-fg">{documento.titulo}</TableCell>
                      <TableCell>{documento.tipo || "Não informado"}</TableCell>
                      <TableCell>
                        {documento.arquivo_url ? (
                          <a
                            href={documento.arquivo_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-semibold text-brand-700 hover:underline dark:text-brand-300"
                          >
                            <FileText className="size-4" aria-hidden />
                            Abrir arquivo
                          </a>
                        ) : (
                          <span className="text-fg-subtle">Não informado</span>
                        )}
                      </TableCell>
                      <TableCell>{documento.usuario_nome || "Não informado"}</TableCell>
                      <TableCell className="tabular">{formatarData(documento.criado_em.slice(0, 10))}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </Tabs.Content>
    </Tabs.Root>
  );
}

function Dado({ rotulo, valor }: { rotulo: string; valor: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-surface-muted/50 px-4 py-3">
      <dt className="text-xs font-semibold uppercase tracking-wide text-fg-subtle">{rotulo}</dt>
      <dd className="mt-1 text-sm font-medium text-fg">{valor}</dd>
    </div>
  );
}

