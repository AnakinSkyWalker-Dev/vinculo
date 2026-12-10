import type { Metadata } from "next";
import { BarChart3, TrendingDown, Wallet } from "lucide-react";
import { usuarioComPermissao } from "@/lib/auth";
import { AcessoNegado } from "@/components/comuns/acesso-negado";
import { despesasPorCategoria, listarDespesas, saldoPeriodo, totaisDespesas } from "@/lib/consultas/financeiro";
import { formatarData, formatarMoeda, formatarNumero } from "@/lib/utils";
import { Badge, type VarianteBadge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AcoesDespesa } from "./components/acoes-despesa";
import { CartaoKpi } from "@/components/comuns/cartao-kpi";
import { CabecalhoPagina } from "@/components/comuns/cabecalho-pagina";
import { DialogoDespesa } from "./components/dialogo-despesa";
import { FiltrosDespesas } from "./components/filtros-despesas";
import { GraficoDespesas } from "./components/grafico-despesas";
import { today } from "@/lib/db/client";
import { primeiroValor } from "@/lib/formularios";
import { rotuloCategoriaDespesa, rotuloFormaPagamento, rotuloStatusDespesa } from "@/lib/validacao";

export const metadata: Metadata = { title: "Despesas" };

/** Limites abertos usados quando o filtro de periodo nao e informado. */
const DATA_MIN = "0000-01-01";
const DATA_MAX = "9999-12-31";

const VARIANTE_STATUS: Record<string, VarianteBadge> = {
  registrada: "neutro",
  paga: "sucesso",
  anulada: "perigo",
};

const VARIANTE_CATEGORIA: Record<string, VarianteBadge> = {
  material_consumivel: "teal",
  alimentacao: "ambar",
  manutencao: "info",
  transporte: "info",
  equipamento: "marca",
  evento: "ambar",
  capacitacao: "marca",
  servicos: "teal",
  outros: "neutro",
};



export default async function PaginaDespesas({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const usuario = await usuarioComPermissao("despesas:ver");
  if (!usuario) {
    return (
      <AcessoNegado descricao="Seu perfil não possui permissão para consultar as despesas da instituição." />
    );
  }

  const sp = await searchParams;

  const q = primeiroValor(sp.q).trim();
  const categoria = primeiroValor(sp.categoria) || "todos";
  const status = primeiroValor(sp.status) || "todos";
  const dataInicio = primeiroValor(sp.dataInicio);
  const dataFim = primeiroValor(sp.dataFim);
  const inicio = dataInicio || DATA_MIN;
  const fim = dataFim || DATA_MAX;
  const periodoAtivo = Boolean(dataInicio || dataFim);

  const despesas = await listarDespesas({ categoria, status, dataInicio, dataFim, busca: q });
  const totais = await totaisDespesas(inicio, fim);
  const saldo = await saldoPeriodo(inicio, fim);
  const porCategoria = await despesasPorCategoria(inicio, fim);

  const dadosGrafico = porCategoria.map((item) => ({
    rotulo: rotuloCategoriaDespesa[item.categoria] ?? item.categoria,
    valor: item.total,
    quantidade: item.quantidade,
  }));

  const saldoPositivo = saldo.saldo >= 0;

  return (
    <>
      <CabecalhoPagina
        titulo="Despesas"
        descricao="Registro das saídas de recursos da instituição, com baixa por pagamento e anulação auditadas. A contabilidade financeira oficial permanece a cargo da administração da APAE de Manoel Ribas."
        acoes={<DialogoDespesa dataPadrao={today()} />}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <CartaoKpi
          rotulo="Total de despesas"
          valor={formatarMoeda(totais.total)}
          detalhe={
            periodoAtivo ? "Somatório do período selecionado" : "Somatório de todos os registros"
          }
          icone={TrendingDown}
          tom="marca"
        />
        <CartaoKpi
          rotulo="Saldo do período"
          valor={formatarMoeda(saldo.saldo)}
          detalhe={`Entradas ${formatarMoeda(saldo.entradas)} · Saídas ${formatarMoeda(saldo.saidas)}`}
          icone={Wallet}
          tom={saldoPositivo ? "sucesso" : "perigo"}
        >
          <div className="flex items-center gap-2 border-t border-line bg-surface-muted/60 px-5 py-2.5">
            <Badge variante={saldoPositivo ? "sucesso" : "perigo"}>
              {saldoPositivo ? "Saldo positivo" : "Saldo negativo"}
            </Badge>
            <span className="text-xs text-fg-muted">
              {periodoAtivo
                ? "Entradas menos saídas do período selecionado"
                : "Entradas menos saídas de todos os registros"}
            </span>
          </div>
        </CartaoKpi>
        <CartaoKpi
          rotulo="Quantidade de despesas"
          valor={formatarNumero(totais.quantidade)}
          detalhe="Despesas anuladas não entram na contagem"
          icone={BarChart3}
          tom="ambar"
        />
      </div>

      <div className="mt-6">
        <FiltrosDespesas valores={{ q, categoria, status, dataInicio, dataFim }} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-1">
          <CardHeader>
            <CardTitle>Despesas por categoria</CardTitle>
          </CardHeader>
          <CardContent>
            {dadosGrafico.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="Sem dados para o gráfico"
                description="Registre despesas ou ajuste o período dos filtros para visualizar a distribuição por categoria."
              />
            ) : (
              <GraficoDespesas dados={dadosGrafico} />
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0 xl:col-span-2">
          <CardHeader>
            <CardTitle>Despesas registradas</CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead>Fornecedor</TableHead>
                  <TableHead>Forma de pagamento</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {despesas.length === 0 ? (
                  <TableEmpty
                    colSpan={8}
                    title="Nenhuma despesa encontrada"
                    description="Ajuste os filtros ou use o botão “Registrar despesa” para incluir a primeira despesa do período."
                  />
                ) : (
                  despesas.map((despesa) => (
                    <TableRow key={despesa.id}>
                      <TableCell className="whitespace-nowrap text-fg-muted">
                        {formatarData(despesa.data)}
                      </TableCell>
                      <TableCell className="font-semibold text-fg">{despesa.descricao}</TableCell>
                      <TableCell>
                        <Badge variante={VARIANTE_CATEGORIA[despesa.categoria] ?? "neutro"}>
                          {rotuloCategoriaDespesa[despesa.categoria] ?? despesa.categoria}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-fg-muted">
                        {despesa.fornecedor ?? "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-fg-muted">
                        {despesa.forma_pagamento
                          ? (rotuloFormaPagamento[despesa.forma_pagamento] ?? despesa.forma_pagamento)
                          : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-bold text-fg tabular">
                        {formatarMoeda(despesa.valor)}
                      </TableCell>
                      <TableCell>
                        <Badge variante={VARIANTE_STATUS[despesa.status] ?? "neutro"}>
                          {rotuloStatusDespesa[despesa.status] ?? despesa.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <AcoesDespesa
                          id={despesa.id}
                          status={despesa.status}
                          descricao={despesa.descricao}
                        />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
