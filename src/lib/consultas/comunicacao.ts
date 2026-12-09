import { query, queryOne } from "@/lib/db/client";

/* -------------------------------------------------------------------------- */
/* Tipos                                                                       */
/* -------------------------------------------------------------------------- */

export interface EventoAgenda {
  id: number;
  titulo: string;
  descricao: string | null;
  tipo: string;
  data: string;
  hora_inicio: string | null;
  hora_fim: string | null;
  local: string | null;
  atendido_id: number | null;
  usuario_id: number | null;
  criado_em: string;
  atendido_nome?: string | null;
  usuario_nome?: string | null;
}

export interface Template {
  id: number;
  titulo: string;
  canal: string;
  conteudo: string;
  categoria: string | null;
  criado_em: string;
}

export interface Comunicacao {
  id: number;
  titulo: string;
  corpo: string;
  canal: string;
  tipo: string;
  status: string;
  data_envio: string | null;
  responsavel_id: number | null;
  criado_em: string;
  responsavel_nome?: string | null;
  total_destinatarios?: number;
  enviados?: number;
  respondidos?: number;
}

export interface Destinatario {
  id: number;
  comunicacao_id: number;
  responsavel_id: number;
  status: string;
  enviado_em: string | null;
  lido_em: string | null;
  respondido_em: string | null;
  responsavel_nome?: string;
  responsavel_telefone?: string;
  vinculo?: string;
  nome_atendido?: string | null;
}

/* -------------------------------------------------------------------------- */
/* Agenda                                                                       */
/* -------------------------------------------------------------------------- */

export async function listarEventos(filtro: {
  dataInicio?: string;
  dataFim?: string;
  tipo?: string;
} = {}): Promise<EventoAgenda[]> {
  const condicoes: string[] = [];
  const params: unknown[] = [];

  if (filtro.dataInicio) {
    condicoes.push("e.data >= ?");
    params.push(filtro.dataInicio);
  }
  if (filtro.dataFim) {
    condicoes.push("e.data <= ?");
    params.push(filtro.dataFim);
  }
  if (filtro.tipo && filtro.tipo !== "todos") {
    condicoes.push("e.tipo = ?");
    params.push(filtro.tipo);
  }

  const where = condicoes.length ? `WHERE ${condicoes.join(" AND ")}` : "";

  return query<EventoAgenda>(
    `SELECT e.*, a.nome AS atendido_nome, u.nome AS usuario_nome
     FROM eventos_agenda e
     LEFT JOIN atendidos a ON a.id = e.atendido_id
     LEFT JOIN usuarios u ON u.id = e.usuario_id
     ${where}
     ORDER BY e.data, e.hora_inicio, e.id
     LIMIT 300`,
    ...params,
  );
}

export async function eventosDoMes(ano: number, mes: number): Promise<EventoAgenda[]> {
  const primeiro = `${ano}-${String(mes).padStart(2, "0")}-01`;
  const ultimo = `${ano}-${String(mes).padStart(2, "0")}-31`;
  return listarEventos({ dataInicio: primeiro, dataFim: ultimo });
}

/* -------------------------------------------------------------------------- */
/* Templates                                                                    */
/* -------------------------------------------------------------------------- */

export async function listarTemplates(): Promise<Template[]> {
  return query<Template>("SELECT * FROM templates ORDER BY titulo, id");
}

/* -------------------------------------------------------------------------- */
/* Comunicações                                                                 */
/* -------------------------------------------------------------------------- */

export async function listarComunicacoes(filtro: { status?: string; tipo?: string } = {}): Promise<Comunicacao[]> {
  const condicoes: string[] = [];
  const params: unknown[] = [];
  if (filtro.status && filtro.status !== "todos") {
    condicoes.push("c.status = ?");
    params.push(filtro.status);
  }
  if (filtro.tipo && filtro.tipo !== "todos") {
    condicoes.push("c.tipo = ?");
    params.push(filtro.tipo);
  }
  const where = condicoes.length ? `WHERE ${condicoes.join(" AND ")}` : "";

  return query<Comunicacao>(
    `SELECT c.*, u.nome AS responsavel_nome,
            (SELECT COUNT(*) FROM comunicacoes_destinatarios cd WHERE cd.comunicacao_id = c.id) AS total_destinatarios,
            (SELECT COUNT(*) FROM comunicacoes_destinatarios cd WHERE cd.comunicacao_id = c.id AND cd.status IN ('enviado','lido','respondido')) AS enviados,
            (SELECT COUNT(*) FROM comunicacoes_destinatarios cd WHERE cd.comunicacao_id = c.id AND cd.status = 'respondido') AS respondidos
     FROM comunicacoes c LEFT JOIN usuarios u ON u.id = c.responsavel_id
     ${where}
     ORDER BY c.criado_em DESC, c.id DESC LIMIT 200`,
    ...params,
  );
}

/**
 * Destinatarios de varias comunicacoes em uma unica consulta.
 *
 * Evita o N+1 da tela de comunicacao (uma consulta por comunicacao) e mantem
 * o agrupamento por comunicacao para a tabela.
 */
export async function listarDestinatariosPorComunicacao(
  comunicacaoIds: number[],
): Promise<Map<number, Destinatario[]>> {
  const agrupados = new Map<number, Destinatario[]>();
  if (comunicacaoIds.length === 0) return agrupados;

  const marcadores = comunicacaoIds.map(() => "?").join(", ");
  const registros = await query<Destinatario & { comunicacao_id: number }>(
    `SELECT cd.*, cd.comunicacao_id, r.nome AS responsavel_nome, r.telefone AS responsavel_telefone, r.vinculo,
            (SELECT a.nome FROM atendidos a WHERE a.responsavel_id = r.id AND a.situacao = 'ativo' LIMIT 1) AS nome_atendido
     FROM comunicacoes_destinatarios cd
     JOIN responsaveis r ON r.id = cd.responsavel_id
     WHERE cd.comunicacao_id IN (${marcadores})
     ORDER BY r.nome, cd.id`,
    ...comunicacaoIds,
  );

  for (const registro of registros) {
    const lista = agrupados.get(registro.comunicacao_id) ?? [];
    lista.push(registro);
    agrupados.set(registro.comunicacao_id, lista);
  }
  return agrupados;
}

/** Total de avisos efetivamente enviados no periodo (indicador 1.5.6). */
export async function totalAvisosEnviados(dataInicio?: string, dataFim?: string): Promise<number> {
  const condicoes = ["c.status = 'enviado'"];
  const params: unknown[] = [];
  if (dataInicio) {
    condicoes.push("c.data_envio >= ?");
    params.push(dataInicio);
  }
  if (dataFim) {
    condicoes.push("c.data_envio <= ?");
    params.push(dataFim);
  }
  return Number(
    (await queryOne<{ total: number }>(
      `SELECT COUNT(*) AS total FROM comunicacoes c WHERE ${condicoes.join(" AND ")}`,
      ...params,
    ))?.total ?? 0,
  );
}

/** Resumo por canal, para o painel de comunicacao. */
export async function comunicacoesPorCanal(): Promise<{ canal: string; total: number; enviados: number }[]> {
  return query<{ canal: string; total: number; enviados: number }>(
    `SELECT c.canal AS canal,
            COUNT(DISTINCT c.id) AS total,
            COUNT(DISTINCT CASE WHEN c.status = 'enviado' THEN c.id END) AS enviados
     FROM comunicacoes c GROUP BY c.canal ORDER BY total DESC, c.canal`,
  );
}

/** Media de destinatarios por comunicacao enviada (alcance das familias). */
export async function mediaAlcanceFamilias(): Promise<number> {
  const media = (await queryOne<{ media: number | null }>(
    `SELECT CAST(AVG(qtd) AS DOUBLE PRECISION) AS media FROM (
       SELECT COUNT(*) AS qtd FROM comunicacoes_destinatarios
       WHERE comunicacao_id IN (SELECT id FROM comunicacoes WHERE status = 'enviado')
       GROUP BY comunicacao_id) AS alcance`,
  ))?.media;
  return media ? Math.round(Number(media) * 10) / 10 : 0;
}
