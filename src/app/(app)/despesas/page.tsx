import type { Metadata } from "next";
import { BarChart3, ShieldAlert, TrendingDown, Wallet } from "lucide-react";
import { usuarioAtual } from "@/lib/auth";
import { despesasPorCategoria, listarDespesas, saldoPeriodo, totaisDespesas } from "@/lib/consultas/financeiro";
import { papelPermite } from "@/lib/rbac";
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
import { CartaoKpi } from "./components/cartao-kpi";
import { DialogoDespesa } from "./components/dialogo-despesa";
import { FiltrosDespesas } from "./components/filtros-despesas";
import { GraficoDespesas } from "./components/grafico-despesas";
import { ROTULO_CATEGORIA, ROTULO_FORMA_PAGAMENTO, ROTULO_STATUS_DESPESA } from "./components/rotulos";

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

function primeiro(valor: string | string[] | undefined): string {
  if (Array.isArray(valor)) return valor[0] ?? "";
  return valor ?? "";
}

/** Data local no formato AAAA-MM-DD (evita deslocamento de fuso do UTC). */
function hojeLocal(): string {
  const agora = new Date();
  const mes = String(agora.getMonth() + 1).padStart(2, "0");
  const dia = String(agora.getDate()).padStart(2, "0");
  return `${agora.getFullYear()}-${mes}-${dia}`;
}

export default async function PaginaDespesas({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const usuario = await usuarioAtual();
  if (!usuario || !papelPermite(usuario.papel, "despesas:ver")) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Acesso não autorizado"
        description="Seu perfil não possui permissão para consultar as despesas da instituição."
      />
    );
  }

  const sp = await searchParams;

  const q = primeiro(sp.q).trim();
  const categoria = primeiro(sp.categoria) || "todos";
  const status = primeiro(sp.status) || "todos";
  const dataInicio = primeiro(sp.dataInicio);
  const dataFim = primeiro(sp.dataFim);
  const inicio = dataInicio || DATA_MIN;
  const fim = dataFim || DATA_MAX;
  const periodoAtivo = Boolean(dataInicio || dataFim);

  const despesas = listarDespesas({ categoria, status, dataInicio, dataFim, busca: q });
  const totais = totaisDespesas(inicio, fim);
  const saldo = saldoPeriodo(inicio, fim);
  const porCategoria = despesasPorCategoria(inicio, fim);

  const dadosGrafico = porCategoria.map((item) => ({
    rotulo: ROTULO_CATEGORIA[item.categoria] ?? item.categoria,
    valor: item.total,
    quantidade: item.quantidade,
  }));

  const saldoPositivo = saldo.saldo >= 0;

  return (
    <>
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-balance text-2xl font-extrabold tracking-tight text-fg lg:text-[28px]">
            Despesas
          </h1>
          <p className="mt-1.5 max-w-3xl text-pretty text-sm leading-relaxed text-fg-muted">
            Registro das saídas de recursos da instituição, com baixa por pagamento e
            anulação auditadas. A contabilidade financeira oficial permanece a cargo da
            administração da APAE de Manoel Ribas.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <DialogoDespesa dataPadrao={hojeLocal()} />
        </div>
      </header>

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
                          {ROTULO_CATEGORIA[despesa.categoria] ?? despesa.categoria}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-fg-muted">
                        {despesa.fornecedor ?? "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-fg-muted">
                        {despesa.forma_pagamento
                          ? (ROTULO_FORMA_PAGAMENTO[despesa.forma_pagamento] ?? despesa.forma_pagamento)
                          : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-bold text-fg tabular">
                        {formatarMoeda(despesa.valor)}
                      </TableCell>
                      <TableCell>
                        <Badge variante={VARIANTE_STATUS[despesa.status] ?? "neutro"}>
                          {ROTULO_STATUS_DESPESA[despesa.status] ?? despesa.status}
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
