import type { Metadata } from "next";
import { ChartPie, HeartHandshake, ShieldAlert, Wallet } from "lucide-react";
import { usuarioAtual } from "@/lib/auth";
import { doacoesPorTipo, listarDoacoes, totaisDoacoes } from "@/lib/consultas/financeiro";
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
import { AcoesDoacao } from "./components/acoes-doacao";
import { CartaoKpi } from "./components/cartao-kpi";
import { DialogoDoacao } from "./components/dialogo-doacao";
import { FiltrosDoacoes } from "./components/filtros-doacoes";
import { GraficoDoacoes } from "./components/grafico-doacoes";
import {
  ROTULO_DOADOR_TIPO,
  ROTULO_FORMA_PAGAMENTO,
  ROTULO_STATUS_DOACAO,
  ROTULO_TIPO_DOACAO,
} from "./components/rotulos";

export const metadata: Metadata = { title: "Doações" };

/** Limites abertos usados quando o filtro de periodo nao e informado. */
const DATA_MIN = "0000-01-01";
const DATA_MAX = "9999-12-31";

const VARIANTE_STATUS: Record<string, VarianteBadge> = {
  registrada: "neutro",
  confirmada: "sucesso",
  anulada: "perigo",
};

const VARIANTE_TIPO: Record<string, VarianteBadge> = {
  financeira: "marca",
  material: "teal",
  servico: "ambar",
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

export default async function PaginaDoacoes({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const usuario = await usuarioAtual();
  if (!usuario || !papelPermite(usuario.papel, "doacoes:ver")) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Acesso não autorizado"
        description="Seu perfil não possui permissão para consultar as doações da instituição."
      />
    );
  }

  const sp = await searchParams;

  const q = primeiro(sp.q).trim();
  const tipo = primeiro(sp.tipo) || "todos";
  const status = primeiro(sp.status) || "todos";
  const dataInicio = primeiro(sp.dataInicio);
  const dataFim = primeiro(sp.dataFim);
  const inicio = dataInicio || DATA_MIN;
  const fim = dataFim || DATA_MAX;
  const periodoAtivo = Boolean(dataInicio || dataFim);

  const doacoes = listarDoacoes({ tipo, status, dataInicio, dataFim, busca: q });
  const totais = totaisDoacoes(inicio, fim);
  const porTipo = doacoesPorTipo(inicio, fim);

  const dadosGrafico = porTipo.map((item) => ({
    rotulo: ROTULO_TIPO_DOACAO[item.tipo] ?? item.tipo,
    valor: item.total,
    quantidade: item.quantidade,
  }));

  return (
    <>
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-balance text-2xl font-extrabold tracking-tight text-fg lg:text-[28px]">
            Doações
          </h1>
          <p className="mt-1.5 max-w-3xl text-pretty text-sm leading-relaxed text-fg-muted">
            Registro das entradas de recursos recebidas pela instituição, com confirmação e
            anulação auditadas. A contabilidade financeira oficial permanece a cargo da
            administração da APAE de Manoel Ribas.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <DialogoDoacao dataPadrao={hojeLocal()} />
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <CartaoKpi
          rotulo="Total recebido"
          valor={formatarMoeda(totais.total)}
          detalhe={
            periodoAtivo ? "Somatório do período selecionado" : "Somatório de todos os registros"
          }
          icone={Wallet}
          tom="marca"
        />
        <CartaoKpi
          rotulo="Doações financeiras"
          valor={formatarMoeda(totais.financeira)}
          detalhe="Recursos em dinheiro no período"
          icone={HeartHandshake}
          tom="teal"
        />
        <CartaoKpi
          rotulo="Quantidade de doações"
          valor={formatarNumero(totais.quantidade)}
          detalhe="Doações anuladas não entram na contagem"
          icone={ChartPie}
          tom="ambar"
        />
      </div>

      <div className="mt-6">
        <FiltrosDoacoes
          valores={{ q, tipo, status, dataInicio, dataFim }}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-1">
          <CardHeader>
            <CardTitle>Doações por tipo</CardTitle>
          </CardHeader>
          <CardContent>
            {dadosGrafico.length === 0 ? (
              <EmptyState
                icon={ChartPie}
                title="Sem dados para o gráfico"
                description="Registre doações ou ajuste o período dos filtros para visualizar a distribuição por tipo."
              />
            ) : (
              <GraficoDoacoes dados={dadosGrafico} />
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0 xl:col-span-2">
          <CardHeader>
            <CardTitle>Doações registradas</CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Doador</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Forma</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {doacoes.length === 0 ? (
                  <TableEmpty
                    colSpan={8}
                    title="Nenhuma doação encontrada"
                    description="Ajuste os filtros ou use o botão “Registrar doação” para incluir a primeira doação do período."
                  />
                ) : (
                  doacoes.map((doacao) => (
                    <TableRow key={doacao.id}>
                      <TableCell className="whitespace-nowrap text-fg-muted">
                        {formatarData(doacao.data)}
                      </TableCell>
                      <TableCell>
                        <p className="font-semibold text-fg">{doacao.doador_nome}</p>
                        <p className="text-xs text-fg-subtle">
                          {ROTULO_DOADOR_TIPO[doacao.doador_tipo] ?? doacao.doador_tipo}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge variante={VARIANTE_TIPO[doacao.tipo] ?? "neutro"}>
                          {ROTULO_TIPO_DOACAO[doacao.tipo] ?? doacao.tipo}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-fg-muted">
                        {doacao.forma
                          ? (ROTULO_FORMA_PAGAMENTO[doacao.forma] ?? doacao.forma)
                          : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-bold text-fg tabular">
                        {formatarMoeda(doacao.valor)}
                      </TableCell>
                      <TableCell className="max-w-[220px]">
                        <span className="block truncate text-fg-muted" title={doacao.descricao ?? undefined}>
                          {doacao.descricao ?? "—"}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variante={VARIANTE_STATUS[doacao.status] ?? "neutro"}>
                          {ROTULO_STATUS_DOACAO[doacao.status] ?? doacao.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <AcoesDoacao
                          id={doacao.id}
                          status={doacao.status}
                          nomeDoador={doacao.doador_nome}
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
