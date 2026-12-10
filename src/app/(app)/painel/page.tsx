import Link from "next/link";
import {
  Users,
  HeartHandshake,
  Wallet,
  CalendarDays,
  MessageSquare,
  Package,
  AlertTriangle,
  TrendingUp,
  Plus,
  UserPlus,
  Receipt,
  Send,
  ClipboardList,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { CabecalhoPagina } from "@/components/comuns/cabecalho-pagina";
import { CartaoKpi, AcaoRapida } from "@/components/comuns/kpi";
import {
  GraficoAtendimentos,
  GraficoFinanceiro,
  GraficoCategorias,
} from "@/components/comuns/graficos";
import {
  contarAtendidosAtivos,
  contarAtendidos,
  percentualRegistrosCompletos,
  duplicidadesPossiveis,
  agendaDoDia,
  tempoMedioRespostaHoras,
} from "@/lib/consultas/pessoas";
import {
  saldoPeriodo,
  despesasPorCategoria,
  itensEmAlerta,
  totalItensEmEstoque,
} from "@/lib/consultas/financeiro";
import { totalAvisosEnviados, mediaAlcanceFamilias } from "@/lib/consultas/comunicacao";
import {
  atendimentosPorMes,
  financeiroPorMes,
  compararIndicadores,
} from "@/lib/consultas/indicadores";
import { usuarioComPermissao } from "@/lib/auth";
import { AcessoNegado } from "@/components/comuns/acesso-negado";
import { today } from "@/lib/db/client";
import { formatarData, formatarMoeda } from "@/lib/utils";
import { rotuloTipoAtendimento, rotuloStatusAtendimento } from "@/lib/validacao";

export const metadata = { title: "Painel" };

export default async function PaginaPainel() {
  // O painel agrega indicadores de toda a instituicao: acesso restrito.
  const usuario = await usuarioComPermissao("painel:ver");
  if (!usuario) return <AcessoNegado />;

  const dataAtual = today();
  const mesAtual = dataAtual.slice(0, 7);
  const inicioMes = `${mesAtual}-01`;
  const fimMes = `${mesAtual}-31`;

  const totalAtendidos = await contarAtendidos();
  const ativos = await contarAtendidosAtivos();
  const completos = await percentualRegistrosCompletos();
  const duplicidades = (await duplicidadesPossiveis()).length;
  const saldo = await saldoPeriodo(inicioMes, fimMes);
  const avisos = await totalAvisosEnviados();
  const alertas = await itensEmAlerta();
  const agenda = await agendaDoDia(dataAtual);
  const atendimentosMes = await atendimentosPorMes(6);
  const financeiroMes = await financeiroPorMes(6);
  const categorias = (await despesasPorCategoria(inicioMes, fimMes)).slice(0, 6);
  const comparacao = await compararIndicadores();
  const tempoResposta = await tempoMedioRespostaHoras();
  const itensEmEstoque = await totalItensEmEstoque();
  const alcanceFamilias = await mediaAlcanceFamilias();

  const totalAtendimentosMes = atendimentosMes.reduce((s, m) => s + m.total, 0);
  const realizadosMes = atendimentosMes.reduce((s, m) => s + m.realizados, 0);
  const completude = comparacao.find((c) => c.chave === "percentual_registros_completos");

  const agendaDeHoje = [
    ...agenda.atendimentos.map((a) => ({
      id: `at-${a.id}`,
      titulo: `${rotuloTipoAtendimento[a.tipo] ?? a.tipo} — ${a.atendido_nome ?? ""}`,
      hora: a.hora_inicio ?? "—",
      local: a.local,
      status: a.status,
      tipo: "Atendimento",
    })),
    ...agenda.eventos.map((e) => ({
      id: `ev-${e.id}`,
      titulo: e.titulo,
      hora: e.hora_inicio ?? "—",
      local: e.local,
      status: null,
      tipo: e.tipo,
    })),
  ].sort((a, b) => a.hora.localeCompare(b.hora));

  return (
    <>
      <CabecalhoPagina
        titulo={`Olá, ${usuario.nome.split(" ")[0]}`}
        descricao={`Visão consolidada da APAE de Manoel Ribas em ${formatarData(dataAtual)}. Dados de apoio administrativo para a equipe.`}
        acoes={
          <>
            <Button asChild variant="secondary">
              <Link href="/atendidos">
                <Users /> Atendidos
              </Link>
            </Button>
            <Button asChild>
              <Link href="/comunicacao">
                <Send /> Nova comunicação
              </Link>
            </Button>
          </>
        }
      />

      {/* Indicadores principais */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <CartaoKpi
          rotulo="Atendidos ativos"
          valor={ativos}
          detalhe={`${totalAtendidos} cadastrados no total`}
          icone={Users}
          tom="marca"
        />
        <CartaoKpi
          rotulo="Completude dos registros"
          valor={`${completos}%`}
          detalhe="Cadastros com todos os campos essenciais"
          icone={ClipboardList}
          tom="teal"
          variacao={
            completude && completude.base !== null
              ? { valor: completos - completude.base, positivo: completos >= completude.base }
              : null
          }
        />
        <CartaoKpi
          rotulo="Saldo do mês"
          valor={formatarMoeda(saldo.saldo)}
          detalhe={`Entradas ${formatarMoeda(saldo.entradas)} · Saídas ${formatarMoeda(saldo.saidas)}`}
          icone={Wallet}
          tom={saldo.saldo >= 0 ? "teal" : "perigo"}
        />
        <CartaoKpi
          rotulo="Avisos enviados"
          valor={avisos}
          detalhe="Comunicações enviadas às famílias"
          icone={MessageSquare}
          tom="ambar"
        />
      </div>

      {/* Alertas operacionais */}
      {(duplicidades > 0 || alertas.length > 0) && (
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {duplicidades > 0 && (
            <Card className="border-warning/30 bg-warning-bg/40">
              <CardContent className="flex items-start gap-4 p-5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-warning-bg text-warning">
                  <AlertTriangle className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-fg">
                    {duplicidades} registro(s) possivelmente duplicado(s)
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-fg-muted">
                    Nomes coincidentes podem indicar cadastro repetido. Revise em Atendidos.
                  </p>
                </div>
                <Button asChild variant="outline" size="sm" className="shrink-0">
                  <Link href="/atendidos">Revisar</Link>
                </Button>
              </CardContent>
            </Card>
          )}
          {alertas.length > 0 && (
            <Card className="border-danger/30 bg-danger-bg/40">
              <CardContent className="flex items-start gap-4 p-5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-danger-bg text-danger">
                  <Package className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-fg">
                    {alertas.length} item(ns) de estoque abaixo do mínimo
                  </p>
                  <p className="mt-1 truncate text-xs leading-relaxed text-fg-muted">
                    {alertas
                      .slice(0, 3)
                      .map((i) => i.nome)
                      .join(", ")}
                    {alertas.length > 3 ? "..." : ""}
                  </p>
                </div>
                <Button asChild variant="outline" size="sm" className="shrink-0">
                  <Link href="/estoque">Repor</Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Gráficos */}
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Atendimentos nos últimos 6 meses</CardTitle>
              <CardDescription>
                {totalAtendimentosMes} registrados, {realizadosMes} realizados
              </CardDescription>
            </div>
            <Badge variante="marca">
              <TrendingUp className="size-3.5" /> {totalAtendimentosMes}
            </Badge>
          </CardHeader>
          <CardContent>
            <GraficoAtendimentos dados={atendimentosMes} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Doações x despesas</CardTitle>
              <CardDescription>Evolução financeira dos últimos 6 meses</CardDescription>
            </div>
            <Badge variante={saldo.saldo >= 0 ? "sucesso" : "perigo"}>
              Saldo {formatarMoeda(saldo.saldo)}
            </Badge>
          </CardHeader>
          <CardContent>
            <GraficoFinanceiro dados={financeiroMes} />
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card className="h-full">
          <CardHeader>
            <div>
              <CardTitle>Agenda de hoje</CardTitle>
              <CardDescription>
                {agendaDeHoje.length} compromisso(s) em {formatarData(dataAtual)}
              </CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/agenda">Ver agenda completa</Link>
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            {agendaDeHoje.length === 0 ? (
              <div className="px-5 pb-5">
                <EmptyState
                  icon={CalendarDays}
                  title="Nenhum compromisso para hoje"
                  description="A agenda do dia está livre. Use o botão ao lado para registrar um evento ou atendimento."
                  action={
                    <Button asChild size="sm">
                      <Link href="/agenda">
                        <Plus /> Agendar evento
                      </Link>
                    </Button>
                  }
                />
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {agendaDeHoje.slice(0, 7).map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-col gap-1.5 px-5 py-3 sm:flex-row sm:items-center sm:gap-3"
                  >
                    <span className="w-16 shrink-0 text-sm font-bold tabular text-brand-700 dark:text-brand-300">
                      {item.hora}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-fg sm:truncate">
                        {item.titulo}
                      </span>
                      {item.local && (
                        <span className="block truncate text-xs text-fg-muted">{item.local}</span>
                      )}
                    </span>
                    {/* No celular o selo fica em uma linha propria. */}
                    <span className="shrink-0 sm:ml-auto">
                      {item.status ? (
                        <Badge
                          variante={
                            item.status === "realizado"
                              ? "sucesso"
                              : item.status === "faltou" || item.status === "cancelado"
                                ? "perigo"
                                : "neutro"
                          }
                        >
                          {rotuloStatusAtendimento[item.status] ?? item.status}
                        </Badge>
                      ) : (
                        <Badge variante="marca">{item.tipo}</Badge>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="h-full">
          <CardHeader>
            <div>
              <CardTitle>Despesas por categoria</CardTitle>
              <CardDescription>Acumulado do mês</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {categorias.length === 0 ? (
              <EmptyState
                icon={Receipt}
                title="Sem despesas no mês"
                description="Nenhuma despesa registrada no período atual."
              />
            ) : (
              <GraficoCategorias
                dados={categorias.map((c) => ({ rotulo: c.categoria, valor: c.total }))}
              />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Atalhos */}
      <div className="mt-8">
        <h2 className="mb-4 text-lg font-extrabold tracking-tight text-fg">Ações rápidas</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <AcaoRapida
            href="/atendidos"
            icone={UserPlus}
            titulo="Novo atendido"
            descricao="Cadastrar pessoa atendida"
          />
          <AcaoRapida
            href="/atendimentos"
            icone={ClipboardList}
            titulo="Registrar atendimento"
            descricao="Evolução pedagógica e clínica"
          />
          <AcaoRapida
            href="/doacoes"
            icone={HeartHandshake}
            titulo="Registrar doação"
            descricao="Entrada financeira ou material"
          />
          <AcaoRapida
            href="/comunicacao"
            icone={Send}
            titulo="Enviar comunicado"
            descricao="Aviso com QR Code para famílias"
          />
        </div>
      </div>

      <p className="mt-8 rounded-xl border border-line bg-surface-muted/60 px-4 py-3 text-xs leading-relaxed text-fg-subtle">
        Este painel reún dados administrativos de apoio. Não substitui prontuários clínicos,
        sistemas oficiais do SUS ou decisões técnico-profissionais da equipe. Tempo médio de
        resposta às famílias: {tempoResposta}h · Itens em estoque:{" "}
        {itensEmEstoque} · Média de alcance por comunicado: {alcanceFamilias}.
      </p>
    </>
  );
}
