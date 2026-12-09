import {
  Target,
  TrendingUp,
  TrendingDown,
  Minus,
  Gauge,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CabecalhoPagina } from "@/components/comuns/cabecalho-pagina";
import { AcessoNegado } from "@/components/comuns/acesso-negado";
import { FormularioLinhaBase, FormularioAvaliacao } from "./components/formularios";
import { compararIndicadores, listarLinhaBase } from "@/lib/consultas/indicadores";
import { formatarDataHora, formatarNumero } from "@/lib/utils";
import { usuarioComPermissao } from "@/lib/auth";
import { ehPapel } from "@/lib/rbac";

export const metadata = { title: "Indicadores de desempenho" };

export default async function PaginaIndicadores() {
  // Indicadores agregam dados de toda a instituicao: acesso restrito.
  const usuario = await usuarioComPermissao("indicadores:ver");
  if (!usuario) return <AcessoNegado />;
  const comparacao = await compararIndicadores();
  const historico = await listarLinhaBase();

  const comBase = comparacao.filter((c) => c.base !== null);
  const semBase = comparacao.filter((c) => c.base === null);

  return (
    <>
      <CabecalhoPagina
        titulo="Indicadores de desempenho"
        descricao="Comparação entre a linha de base registrada antes do piloto e o uso real do sistema. É a base para avaliar a qualidade da solução proposta no projeto PIESC."
        acoes={
          <>
            <FormularioAvaliacao />
            <FormularioLinhaBase />
          </>
        }
      />

      {/* Resumo */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-300">
              <Target className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="text-2xl font-extrabold tracking-tight text-fg tabular">
                {comBase.length}/8
              </p>
              <p className="truncate text-xs text-fg-muted">Indicadores com linha de base</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-success-bg text-success">
              <TrendingUp className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="text-2xl font-extrabold tracking-tight text-fg tabular">
                {comBase.filter((c) => c.melhorou === true).length}
              </p>
              <p className="truncate text-xs text-fg-muted">Indicadores em melhora</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-fg-muted">
              <Gauge className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="text-2xl font-extrabold tracking-tight text-fg tabular">
                {historico.length}
              </p>
              <p className="truncate text-xs text-fg-muted">Medições registradas</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Comparativo */}
      <Card className="mt-6">
        <CardHeader>
          <div>
            <CardTitle>Linha de base versus uso atual</CardTitle>
            <CardDescription>
              Para indicadores onde um valor menor é melhor (tempo de busca, duplicidades, tempo de
              resposta), a variação negativa representa melhora.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Indicador</TableHead>
                <TableHead>Linha de base</TableHead>
                <TableHead>Valor atual</TableHead>
                <TableHead>Variação</TableHead>
                <TableHead>Situação</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {comparacao.map((item) => (
                <TableRow key={item.chave}>
                  <TableCell className="font-semibold text-fg">{item.rotulo}</TableCell>
                  <TableCell>
                    {item.base === null ? (
                      <span className="text-fg-subtle">não registrada</span>
                    ) : (
                      <>
                        {formatarNumero(item.base, Number.isInteger(item.base) ? 0 : 1)}{" "}
                        <span className="text-xs text-fg-muted">{item.unidade}</span>
                      </>
                    )}
                  </TableCell>
                  <TableCell>
                    {formatarNumero(item.atual, Number.isInteger(item.atual) ? 0 : 1)}{" "}
                    <span className="text-xs text-fg-muted">{item.unidade}</span>
                  </TableCell>
                  <TableCell className="tabular">
                    {item.variacao === null ? (
                      "—"
                    ) : (
                      <>
                        {item.variacao > 0 ? "+" : ""}
                        {item.variacao} {item.unidade}
                      </>
                    )}
                  </TableCell>
                  <TableCell>
                    {item.melhorou === null ? (
                      <Badge variante="neutro">
                        <Minus className="size-3.5" /> Sem base
                      </Badge>
                    ) : item.melhorou ? (
                      <Badge variante="sucesso">
                        <TrendingUp className="size-3.5" /> Melhorou
                      </Badge>
                    ) : (
                      <Badge variante="atencao">
                        <TrendingDown className="size-3.5" /> Atenção
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Indicadores sem linha de base */}
      {semBase.length > 0 && (
        <Card className="mt-6 border-warning/30 bg-warning-bg/30">
          <CardContent className="flex flex-col gap-4 p-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-bold text-fg">
                {semBase.length} indicador(es) ainda sem linha de base
              </p>
              <p className="mt-1 text-xs leading-relaxed text-fg-muted">
                Sem a medição inicial não é possível quantificar a melhoria. Registre a linha de
                base para completar o quadro de qualidade.
              </p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {semBase.map((item) => (
                  <li
                    key={item.chave}
                    className="rounded-full border border-warning/25 bg-surface px-2.5 py-1 text-xs font-medium text-fg-muted"
                  >
                    {item.rotulo}
                  </li>
                ))}
              </ul>
            </div>
            {ehPapel(usuario.papel, "direcao", "secretaria") && <FormularioLinhaBase />}
          </CardContent>
        </Card>
      )}

      {/* Histórico de medições */}
      <Card className="mt-6">
        <CardHeader>
          <div>
            <CardTitle>Histórico de medições</CardTitle>
            <CardDescription>Todas as medidas de linha de base registradas no sistema</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {historico.length === 0 ? (
            <p className="px-5 py-8 text-sm text-fg-muted">Nenhuma medição registrada ainda.</p>
          ) : (
            <ul className="divide-y divide-line">
              {historico.map((linha) => (
                <li key={linha.id} className="flex items-center gap-4 px-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-fg">{linha.rotulo}</p>
                    <p className="truncate text-xs text-fg-muted">
                      {linha.periodo ?? "Sem período"} · registrado em{" "}
                      {formatarDataHora(linha.registrado_em)}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-bold tabular text-fg">
                    {formatarNumero(linha.valor, Number.isInteger(linha.valor) ? 0 : 1)}{" "}
                    <span className="text-xs font-medium text-fg-muted">{linha.unidade}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </>
  );
}
