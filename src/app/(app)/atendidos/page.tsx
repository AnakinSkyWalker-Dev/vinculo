import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ClipboardList, Eye, UserCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CabecalhoPagina } from "@/components/comuns/cabecalho-pagina";
import { AcessoNegado } from "@/components/comuns/acesso-negado";
import { usuarioComPermissao } from "@/lib/auth";
import { CartaoResumo } from "@/components/comuns/cartao-resumo";
import {
  contarAtendidos,
  contarAtendidosAtivos,
  duplicidadesPossiveis,
  listarAtendidos,
  listarResponsaveis,
  percentualRegistrosCompletos,
} from "@/lib/consultas/pessoas";
import { calcularIdade, formatarData } from "@/lib/utils";
import { AvatarPessoa, BadgeCondicao, BadgeSituacao } from "@/components/comuns/badges";
import { DialogoAtendido } from "./components/dialogo-atendido";
import { FiltrosAtendidos } from "./components/filtros-atendidos";
import { primeiroValor } from "@/lib/formularios";

export const metadata: Metadata = { title: "Atendidos" };

export default async function PaginaAtendidos({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;

  // Guarda de acesso no servidor: a lista de atendidos traz dados de
  // terceiros (nome, condicao, contato) e so a equipe da instituicao pode
  // consultar.
  const usuario = await usuarioComPermissao("atendidos:ver");
  if (!usuario) return <AcessoNegado />;

  const q = primeiroValor(sp.q);
  const situacao = primeiroValor(sp.situacao) || "todos";
  const condicao = primeiroValor(sp.condicao) || "todos";
  const responsavel = primeiroValor(sp.responsavel);

  const atendidos = await listarAtendidos({
    busca: q,
    situacao,
    condicao,
    responsavelId: responsavel ? Number(responsavel) : undefined,
  });

  const responsaveis = await listarResponsaveis();

  const totalAtendidos = await contarAtendidos();
  const ativos = await contarAtendidosAtivos();
  const percentualCompleto = await percentualRegistrosCompletos();
  const duplicidades = (await duplicidadesPossiveis()).length;

  const filtrando = Boolean(q) || situacao !== "todos" || condicao !== "todos" || Boolean(responsavel);

  return (
    <>
      <CabecalhoPagina
        titulo="Atendidos"
        descricao="Cadastro administrativo das pessoas atendidas pela APAE de Manoel Ribas. Centraliza dados de contato, condição, responsável e histórico de atendimentos, sem substituir o prontuário clínico."
        acoes={<DialogoAtendido responsaveis={responsaveis} />}
      />

      {/* Indicadores de qualidade do cadastro */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <CartaoResumo
          rotulo="Total de atendidos"
          valor={totalAtendidos}
          detalhe="Cadastros existentes na base"
          icone={Users}
          tom="marca"
        />
        <CartaoResumo
          rotulo="Ativos"
          valor={ativos}
          detalhe={`${totalAtendidos - ativos} cadastro(s) inativo(s) ou em egresso`}
          icone={UserCheck}
          tom="teal"
        />
        <CartaoResumo
          rotulo="Registros incompletos"
          valor={totalAtendidos === 0 ? "—" : `${100 - percentualCompleto}%`}
          detalhe={`${percentualCompleto}% dos cadastros com os campos essenciais preenchidos`}
          icone={ClipboardList}
          tom="ambar"
        />
        <CartaoResumo
          rotulo="Possíveis duplicidades"
          valor={duplicidades}
          detalhe="Registros com nome e nascimento coincidentes"
          icone={AlertTriangle}
          tom={duplicidades > 0 ? "perigo" : "neutro"}
        />
      </div>

      {duplicidades > 0 && (
        <Card className="mt-4 border-amber-300/60 bg-amber-50/50 dark:border-amber-800/60 dark:bg-amber-950/20">
          <CardContent className="flex items-start gap-3 p-4">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300">
              <AlertTriangle className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                {duplicidades} registro(s) possivelmente duplicado(s)
              </p>
              <p className="mt-0.5 text-xs text-amber-800/80 dark:text-amber-300/80">
                Nomes coincidentes podem indicar cadastro repetido. Revise os registros antes de
                emitir documentos e comunicados.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filtros */}
      <div className="mt-6">
        <FiltrosAtendidos
          valores={{ q, situacao, condicao, responsavel }}
          responsaveis={responsaveis.map((responsavel) => ({
            id: responsavel.id,
            nome: responsavel.nome,
          }))}
        />
      </div>

      {/* Listagem */}
      <Card className="mt-4">
        <CardContent className="p-0">
          {!filtrando && atendidos.length < totalAtendidos && (
            <p className="border-b border-line bg-surface-muted/60 px-4 py-2.5 text-xs text-fg-muted">
              Exibindo <strong className="text-fg">{atendidos.length}</strong> de{" "}
              <strong className="text-fg">{totalAtendidos}</strong> atendidos. Use a busca ou os
              filtros para localizar os demais registros.
            </p>
          )}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Código</TableHead>
                <TableHead scope="col">Nome</TableHead>
                <TableHead scope="col">Condição</TableHead>
                <TableHead scope="col">Idade</TableHead>
                <TableHead scope="col">Responsável</TableHead>
                <TableHead scope="col">Situação</TableHead>
                <TableHead scope="col">Último atendimento</TableHead>
                <TableHead scope="col">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {atendidos.length === 0 ? (
                <TableEmpty
                  colSpan={8}
                  title={filtrando ? "Nenhum cadastro encontrado" : "Nenhum atendido cadastrado"}
                  description={
                    filtrando
                      ? "Ajuste os filtros ou limpe a busca para ver todos os registros."
                      : "Comece cadastrando a pessoa atendida para organizar o histórico administrativo."
                  }
                  action={
                    <DialogoAtendido
                      responsaveis={responsaveis.map((responsavel) => ({
                        id: responsavel.id,
                        nome: responsavel.nome,
                      }))}
                      rotuloBotao="Cadastrar atendido"
                    />
                  }
                />
              ) : (
                atendidos.map((atendido) => {
                  const idade = calcularIdade(atendido.data_nascimento);
                  return (
                    <TableRow key={atendido.id}>
                      <TableCell className="tabular font-semibold text-fg-muted">
                        {atendido.codigo}
                      </TableCell>
                      <TableCell>
                        <span className="flex items-center gap-3">
                          <AvatarPessoa nome={atendido.nome} />
                          <Link
                            href={`/atendidos/${atendido.id}`}
                            className="font-semibold text-fg hover:text-brand-700 hover:underline dark:hover:text-brand-300"
                          >
                            {atendido.nome}
                          </Link>
                        </span>
                      </TableCell>
                      <TableCell>
                        <BadgeCondicao condicao={atendido.condicao} />
                      </TableCell>
                      <TableCell className="tabular">
                        {idade !== null ? `${idade} anos` : "—"}
                      </TableCell>
                      <TableCell>
                        {atendido.responsavel_nome ? (
                          <span className="flex flex-col">
                            <span className="font-medium text-fg">{atendido.responsavel_nome}</span>
                            <span className="tabular text-xs text-fg-muted">
                              {atendido.responsavel_telefone || "Sem telefone"}
                            </span>
                          </span>
                        ) : (
                          <span className="text-fg-subtle">Não informado</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <BadgeSituacao situacao={atendido.situacao} />
                      </TableCell>
                      <TableCell className="tabular">
                        {formatarData(atendido.ultimo_atendimento)}
                      </TableCell>
                      <TableCell>
                        <Button asChild variant="ghost" size="icon-sm">
                          <Link
                            href={`/atendidos/${atendido.id}`}
                            aria-label={`Ver ficha de ${atendido.nome}`}
                            title="Ver ficha"
                          >
                            <Eye className="size-4" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <p className="mt-6 text-xs leading-relaxed text-fg-subtle">
        Os dados registrados aqui são de apoio administrativo. O prontuário clínico, os sistemas
        oficiais do SUS (CNES) e as decisões técnico-profissionais permanecem sob
        responsabilidade da equipe de saúde.
      </p>
    </>
  );
}
