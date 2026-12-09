import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CabecalhoPagina } from "@/components/comuns/cabecalho-pagina";
import { AcessoNegado } from "@/components/comuns/acesso-negado";
import { usuarioComPermissao, usuarioPode } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { eventosDoMes, listarEventos } from "@/lib/consultas/comunicacao";
import { listarAtendidos, listarAtendimentos } from "@/lib/consultas/pessoas";
import { rotuloTipoAtendimento, rotuloTipoEvento, SEQUENCIAS_COM } from "@/lib/validacao";
import { CalendarioMes } from "./components/calendario-mes";
import { DialogoNovoEvento } from "./components/dialogo-evento";
import { FiltroTipo } from "./components/filtro-tipo";
import { ListaAgenda } from "./components/lista-agenda";
import type { ItemAgenda } from "./components/tipos";

export const metadata = { title: "Agenda" };

const NOMES_MESES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

function pad(valor: number): string {
  return String(valor).padStart(2, "0");
}

function lerNumero(valor: string | string[] | undefined): number | null {
  const numero = Number(Array.isArray(valor) ? valor[0] : valor);
  return Number.isFinite(numero) && numero > 0 ? numero : null;
}

export default async function PaginaAgenda({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const parametros = await searchParams;

  // A agenda e visivel para as familias, mas os atendimentos (que trazem o
  // nome de pessoas atendidas) so aparecem para quem tem permissao.
  const usuario = await usuarioComPermissao("agenda:ver");
  if (!usuario) return <AcessoNegado />;

  const podeVerAtendimentos = usuarioPode(usuario, "atendimentos:ver");
  const podeEditarAgenda = usuarioPode(usuario, "agenda:editar");

  const hoje = new Date();
  const ano = lerNumero(parametros.ano) ?? hoje.getFullYear();
  const mes = Math.min(Math.max(lerNumero(parametros.mes) ?? hoje.getMonth() + 1, 1), 12);
  const tipoBruto = Array.isArray(parametros.tipo) ? parametros.tipo[0] : parametros.tipo;
  const tipo = tipoBruto && tipoBruto in rotuloTipoEvento ? tipoBruto : "todos";

  const primeiroDia = `${ano}-${pad(mes)}-01`;
  const ultimoDia = `${ano}-${pad(mes)}-${pad(new Date(ano, mes, 0).getDate())}`;

  const eventos =
    tipo === "todos"
      ? await eventosDoMes(ano, mes)
      : await listarEventos({ dataInicio: primeiroDia, dataFim: ultimoDia, tipo });
  const atendimentos = podeVerAtendimentos
    ? await listarAtendimentos({ dataInicio: primeiroDia, dataFim: ultimoDia })
    : [];

  const itens: ItemAgenda[] = [
    ...eventos.map((evento) => ({
      chave: `evento-${evento.id}`,
      id: evento.id,
      data: evento.data,
      titulo: evento.titulo,
      tipo: evento.tipo,
      origem: "evento" as const,
      hora_inicio: evento.hora_inicio,
      hora_fim: evento.hora_fim,
      local: evento.local,
      status: null,
      detalhe: evento.atendido_nome ?? evento.usuario_nome ?? null,
    })),
    ...atendimentos.map((atendimento) => ({
      chave: `atendimento-${atendimento.id}`,
      id: atendimento.id,
      data: atendimento.data,
      titulo: atendimento.atendido_nome ?? "Atendimento",
      tipo: atendimento.tipo,
      origem: "atendimento" as const,
      hora_inicio: atendimento.hora_inicio,
      hora_fim: atendimento.hora_fim,
      local: atendimento.local,
      status: atendimento.status,
      detalhe:
        atendimento.atendido_nome
          ? `${rotuloTipoAtendimento[atendimento.tipo] ?? atendimento.tipo} · ${atendimento.atendido_nome}`
          : (rotuloTipoAtendimento[atendimento.tipo] ?? atendimento.tipo),
    })),
  ].sort((a, b) => (a.data === b.data ? (a.hora_inicio ?? "").localeCompare(b.hora_inicio ?? "") : a.data.localeCompare(b.data)));

  const mesAnterior = mes === 1 ? { ano: ano - 1, mes: 12 } : { ano, mes: mes - 1 };
  const proximoMes = mes === 12 ? { ano: ano + 1, mes: 1 } : { ano, mes: mes + 1 };
  const hojeIso = `${hoje.getFullYear()}-${pad(hoje.getMonth() + 1)}-${pad(hoje.getDate())}`;
  const dataPadrao = hojeIso.startsWith(`${ano}-${pad(mes)}`) ? hojeIso : primeiroDia;

  const atendidos = podeEditarAgenda
    ? (await listarAtendidos({ limit: 300 })).map((atendido) => ({
        id: atendido.id,
        nome: atendido.nome,
      }))
    : [];

  return (
    <>
      <CabecalhoPagina
        titulo="Agenda"
        descricao="Organize avisos, reuniões, atendimentos e lembretes em uma única agenda da instituição."
        acoes={
          podeEditarAgenda ? (
            <DialogoNovoEvento dataPadrao={dataPadrao} atendidos={atendidos} />
          ) : undefined
        }
      />

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>
                {NOMES_MESES[mes - 1]} de {ano}
              </CardTitle>
              <CardDescription>
                {itens.length === 0
                  ? "Nenhum compromisso registrado neste mês."
                  : `${eventos.length} evento(s) e ${atendimentos.length} atendimento(s) no mês.`}
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <FiltroTipo
                tipo={tipo}
                mes={mes}
                ano={ano}
                tipos={SEQUENCIAS_COM.tipoEvento.map((valor) => ({
                  valor,
                  rotulo: rotuloTipoEvento[valor],
                }))}
              />
              <nav aria-label="Navegação por mês" className="flex items-center gap-2">
                <Button asChild variant="secondary" size="icon-sm">
                  <Link
                    href={`/agenda?mes=${mesAnterior.mes}&ano=${mesAnterior.ano}&tipo=${tipo}`}
                    aria-label="Ver mês anterior"
                    title="Mês anterior"
                  >
                    <ChevronLeft />
                  </Link>
                </Button>
                <Button asChild variant="secondary" size="icon-sm">
                  <Link
                    href={`/agenda?mes=${proximoMes.mes}&ano=${proximoMes.ano}&tipo=${tipo}`}
                    aria-label="Ver próximo mês"
                    title="Próximo mês"
                  >
                    <ChevronRight />
                  </Link>
                </Button>
              </nav>
            </div>
          </CardHeader>

          <CardContent>
            <CalendarioMes key={`${ano}-${mes}`} ano={ano} mes={mes} itens={itens} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Compromissos do mês</CardTitle>
              <CardDescription>
                Eventos da agenda e atendimentos do módulo de registros administrativos.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <ListaAgenda itens={itens} />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
