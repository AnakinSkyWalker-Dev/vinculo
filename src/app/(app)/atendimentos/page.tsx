import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck, CalendarClock, CalendarX2, ClipboardList } from "lucide-react";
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
import { listarAtendimentos, listarAtendidos } from "@/lib/consultas/pessoas";
import { today } from "@/lib/db/client";
import { formatarData, normalizar } from "@/lib/utils";
import { BadgeStatusAtendimento, BadgeTipoAtendimento } from "@/components/comuns/badges";
import { DialogoAtendimento } from "@/components/comuns/dialogo-atendimento";
import { primeiroValor } from "@/lib/formularios";
import { FiltrosAtendimentos } from "./components/filtros-atendimentos";
import { StatusAtendimento } from "./components/status-atendimento";

export const metadata: Metadata = { title: "Atendimentos" };

export default async function PaginaAtendimentos({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;

  // Historico de atendimento: dado sensivel, restrito a equipe.
  const usuario = await usuarioComPermissao("atendimentos:ver");
  if (!usuario) return <AcessoNegado />;

  const hoje = today();
  const q = primeiroValor(sp.q);
  const status = primeiroValor(sp.status) || "todos";
  const tipo = primeiroValor(sp.tipo) || "todos";
  const dataInicio = primeiroValor(sp.dataInicio) || `${hoje.slice(0, 7)}-01`;
  const dataFim = primeiroValor(sp.dataFim) || hoje;

  const registros = await listarAtendimentos({ status, tipo, dataInicio, dataFim });

  // A consulta nao possui busca textual: o filtro por atendido e aplicado aqui.
  const termo = normalizar(q);
  const atendimentos = termo
    ? registros.filter(
        (registro) =>
          normalizar(registro.atendido_nome ?? "").includes(termo) ||
          normalizar(registro.atendido_codigo ?? "").includes(termo),
      )
    : registros;

  const total = atendimentos.length;
  const realizados = atendimentos.filter((item) => item.status === "realizado").length;
  const agendados = atendimentos.filter((item) => item.status === "agendado").length;
  const faltas = atendimentos.filter((item) => item.status === "faltou").length;

  const listaAtendidos = await listarAtendidos({ limit: 200 });
  const filtrando =
    Boolean(q) || status !== "todos" || tipo !== "todos" || dataInicio !== `${hoje.slice(0, 7)}-01` || dataFim !== hoje;

  return (
    <>
      <CabecalhoPagina
        titulo="Atendimentos"
        descricao="Registro dos atendimentos realizados e agendados pela equipe da APAE de Manoel Ribas. Serve de apoio administrativo e não substitui o prontuário clínico."
        acoes={
          <DialogoAtendimento
            atendidos={listaAtendidos.map((item) => ({
              id: item.id,
              nome: item.nome,
              codigo: item.codigo,
            }))}
            dataPadrao={hoje}
            rotuloBotao="Novo atendimento"
          />
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <CartaoResumo
          rotulo="Atendimentos no período"
          valor={total}
          detalhe={`De ${formatarData(dataInicio)} a ${formatarData(dataFim)}`}
          icone={ClipboardList}
          tom="marca"
        />
        <CartaoResumo
          rotulo="Realizados"
          valor={realizados}
          detalhe="Atendimentos concluídos"
          icone={CalendarCheck}
          tom="teal"
        />
        <CartaoResumo
          rotulo="Agendados"
          valor={agendados}
          detalhe="Compromissos ainda não realizados"
          icone={CalendarClock}
          tom="neutro"
        />
        <CartaoResumo
          rotulo="Faltas"
          valor={faltas}
          detalhe="Comparecimento não realizado"
          icone={CalendarX2}
          tom="perigo"
        />
      </div>

      <div className="mt-6">
        <FiltrosAtendimentos valores={{ q, status, tipo, dataInicio, dataFim }} />
      </div>

      <Card className="mt-4">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Atendido</TableHead>
                <TableHead scope="col">Tipo</TableHead>
                <TableHead scope="col">Data / hora</TableHead>
                <TableHead scope="col">Situação</TableHead>
                <TableHead scope="col">Profissional</TableHead>
                <TableHead scope="col">Local</TableHead>
                <TableHead scope="col">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {atendimentos.length === 0 ? (
                <TableEmpty
                  colSpan={7}
                  title={filtrando ? "Nenhum atendimento encontrado" : "Nenhum atendimento registrado"}
                  description={
                    filtrando
                      ? "Ajuste o período ou os filtros para visualizar outros registros."
                      : "Registre o primeiro atendimento para acompanhar o histórico da equipe."
                  }
                  action={
                    <DialogoAtendimento
                      atendidos={listaAtendidos.map((item) => ({
                        id: item.id,
                        nome: item.nome,
                        codigo: item.codigo,
                      }))}
                      dataPadrao={hoje}
                      rotuloBotao="Novo atendimento"
                    />
                  }
                />
              ) : (
                atendimentos.map((atendimento) => (
                  <TableRow key={atendimento.id}>
                    <TableCell>
                      {atendimento.atendido_id ? (
                        <Link
                          href={`/atendidos/${atendimento.atendido_id}`}
                          className="flex flex-col font-semibold text-fg hover:text-brand-700 hover:underline dark:hover:text-brand-300"
                        >
                          <span>{atendimento.atendido_nome ?? "Atendido"}</span>
                          <span className="tabular text-xs font-medium text-fg-muted">
                            {atendimento.atendido_codigo ?? ""}
                          </span>
                        </Link>
                      ) : (
                        <span className="text-fg-subtle">Não informado</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <BadgeTipoAtendimento tipo={atendimento.tipo} />
                    </TableCell>
                    <TableCell className="tabular">
                      <span className="block">{formatarData(atendimento.data)}</span>
                      <span className="text-xs text-fg-muted">
                        {atendimento.hora_inicio ?? "—"}
                        {atendimento.hora_fim ? ` – ${atendimento.hora_fim}` : ""}
                      </span>
                    </TableCell>
                    <TableCell>
                      <BadgeStatusAtendimento status={atendimento.status} />
                    </TableCell>
                    <TableCell>{atendimento.usuario_nome || "Não informado"}</TableCell>
                    <TableCell>{atendimento.local || "Não informado"}</TableCell>
                    <TableCell>
                      <StatusAtendimento
                        id={atendimento.id}
                        status={atendimento.status}
                        nomeAtendido={atendimento.atendido_nome ?? "atendido"}
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <p className="mt-6 text-xs leading-relaxed text-fg-subtle">
        Registros de apoio administrativo. A evolução clínica e as decisões técnico-profissionais
        permanecem no prontuário e com a equipe responsável.
      </p>
    </>
  );
}
