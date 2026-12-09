import { query, queryOne, today } from "@/lib/db/client";
import { normalizar } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Tipos                                                                       */
/* -------------------------------------------------------------------------- */

export interface Responsavel {
  id: number;
  nome: string;
  cpf: string | null;
  telefone: string;
  email: string | null;
  vinculo: string;
  endereco: string | null;
  criado_em: string;
}

export interface Atendido {
  id: number;
  codigo: string;
  nome: string;
  data_nascimento: string | null;
  sexo: string;
  condicao: string;
  cid: string | null;
  endereco: string | null;
  bairro: string | null;
  municipio: string;
  uf: string;
  telefone: string | null;
  email: string | null;
  responsavel_id: number | null;
  situacao: string;
  foto_url: string | null;
  consentimento_imagem: number;
  consentimento_lgpd: number;
  observacoes: string | null;
  criado_em: string;
  atualizado_em: string;
  responsavel_nome?: string | null;
  responsavel_telefone?: string | null;
  total_atendimentos?: number;
  ultimo_atendimento?: string | null;
}

export interface Atendimento {
  id: number;
  atendido_id: number;
  usuario_id: number | null;
  tipo: string;
  data: string;
  hora_inicio: string | null;
  hora_fim: string | null;
  local: string | null;
  status: string;
  descricao: string | null;
  observacoes: string | null;
  criado_em: string;
  atendido_nome?: string;
  atendido_codigo?: string;
  usuario_nome?: string | null;
}

export interface Documento {
  id: number;
  entidade_tipo: string;
  entidade_id: number | null;
  titulo: string;
  tipo: string | null;
  descricao: string | null;
  arquivo_url: string | null;
  usuario_id: number | null;
  criado_em: string;
  usuario_nome?: string | null;
  entidade_nome?: string | null;
}

/* -------------------------------------------------------------------------- */
/* Responsaveis                                                                */
/* -------------------------------------------------------------------------- */

export function listarResponsaveis(busca?: string): Responsavel[] {
  if (busca && busca.trim()) {
    const termo = `%${normalizar(busca.trim())}%`;
    return query<Responsavel>(
      `SELECT * FROM responsaveis
       WHERE lower(nome) LIKE lower(?) OR replace(replace(lower(nome),'á','a'),'ç','c') LIKE ?
          OR telefone LIKE ?
       ORDER BY nome`,
      termo,
      termo,
      `%${busca.trim()}%`,
    );
  }
  return query<Responsavel>("SELECT * FROM responsaveis ORDER BY nome");
}

export function obterResponsavel(id: number): Responsavel | undefined {
  return queryOne<Responsavel>("SELECT * FROM responsaveis WHERE id = ?", id);
}

/* -------------------------------------------------------------------------- */
/* Atendidos                                                                   */
/* -------------------------------------------------------------------------- */

export interface FiltroAtendidos {
  busca?: string;
  situacao?: string;
  condicao?: string;
  responsavelId?: number;
  limit?: number;
}

export function listarAtendidos(filtro: FiltroAtendidos = {}): Atendido[] {
  const condicoes: string[] = [];
  const params: unknown[] = [];

  if (filtro.busca?.trim()) {
    const termo = `%${filtro.busca.trim()}%`;
    condicoes.push(
      "(a.nome LIKE ? OR a.codigo LIKE ? OR a.cid LIKE ? OR r.nome LIKE ? OR a.bairro LIKE ?)",
    );
    params.push(termo, termo, termo, termo, termo);
  }
  if (filtro.situacao && filtro.situacao !== "todos") {
    condicoes.push("a.situacao = ?");
    params.push(filtro.situacao);
  }
  if (filtro.condicao && filtro.condicao !== "todos") {
    condicoes.push("a.condicao = ?");
    params.push(filtro.condicao);
  }
  if (filtro.responsavelId) {
    condicoes.push("a.responsavel_id = ?");
    params.push(filtro.responsavelId);
  }

  const where = condicoes.length ? `WHERE ${condicoes.join(" AND ")}` : "";
  const limite = filtro.limit ?? 200;

  return query<Atendido>(
    `SELECT a.*, r.nome AS responsavel_nome, r.telefone AS responsavel_telefone,
            (SELECT COUNT(*) FROM atendimentos at WHERE at.atendido_id = a.id) AS total_atendimentos,
            (SELECT MAX(at.data) FROM atendimentos at WHERE at.atendido_id = a.id) AS ultimo_atendimento
     FROM atendidos a
     LEFT JOIN responsaveis r ON r.id = a.responsavel_id
     ${where}
     ORDER BY a.nome
     LIMIT ?`,
    ...params,
    limite,
  );
}

export function obterAtendido(id: number): Atendido | undefined {
  return queryOne<Atendido>(
    `SELECT a.*, r.nome AS responsavel_nome, r.telefone AS responsavel_telefone,
            (SELECT COUNT(*) FROM atendimentos at WHERE at.atendido_id = a.id) AS total_atendimentos,
            (SELECT MAX(at.data) FROM atendimentos at WHERE at.atendido_id = a.id) AS ultimo_atendimento
     FROM atendidos a
     LEFT JOIN responsaveis r ON r.id = a.responsavel_id
     WHERE a.id = ?`,
    id,
  );
}

export function contarAtendidos(): number {
  return queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM atendidos")?.total ?? 0;
}

export function contarAtendidosAtivos(): number {
  return (
    queryOne<{ total: number }>(
      "SELECT COUNT(*) AS total FROM atendidos WHERE situacao = 'ativo'",
    )?.total ?? 0
  );
}

/** Detecta possíveis duplicidades (mesmo nome normalizado e mesmo nascimento). */
export function duplicidadesPossiveis(): Atendido[] {
  return query<Atendido>(
    `SELECT a.*, NULL AS responsavel_nome
     FROM atendidos a
     JOIN (
       SELECT lower(trim(nome)) AS nome_norm, data_nascimento, COUNT(*) AS qtd
       FROM atendidos
       GROUP BY nome_norm, data_nascimento
       HAVING qtd > 1
     ) d ON d.nome_norm = lower(trim(a.nome))
        AND (d.data_nascimento = a.data_nascimento OR a.data_nascimento IS NULL OR d.data_nascimento IS NULL)
     ORDER BY a.nome`,
  );
}

/** Percentual de registros com os campos essenciais preenchidos. */
export function percentualRegistrosCompletos(): number {
  const total =
    queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM atendidos")?.total ?? 0;
  if (total === 0) return 0;
  const completos =
    queryOne<{ total: number }>(
      `SELECT COUNT(*) AS total FROM atendidos
       WHERE nome IS NOT NULL AND trim(nome) <> ''
         AND data_nascimento IS NOT NULL AND trim(data_nascimento) <> ''
         AND condicao IS NOT NULL AND trim(condicao) <> ''
         AND responsavel_id IS NOT NULL
         AND telefone IS NOT NULL AND trim(telefone) <> ''`,
    )?.total ?? 0;
  return Math.round((completos / total) * 100);
}

/* -------------------------------------------------------------------------- */
/* Atendimentos                                                                 */
/* -------------------------------------------------------------------------- */

export function listarAtendimentos(filtro: {
  atendidoId?: number;
  status?: string;
  dataInicio?: string;
  dataFim?: string;
  tipo?: string;
  limite?: number;
} = {}): Atendimento[] {
  const condicoes: string[] = [];
  const params: unknown[] = [];

  if (filtro.atendidoId) {
    condicoes.push("at.atendido_id = ?");
    params.push(filtro.atendidoId);
  }
  if (filtro.status && filtro.status !== "todos") {
    condicoes.push("at.status = ?");
    params.push(filtro.status);
  }
  if (filtro.tipo && filtro.tipo !== "todos") {
    condicoes.push("at.tipo = ?");
    params.push(filtro.tipo);
  }
  if (filtro.dataInicio) {
    condicoes.push("at.data >= ?");
    params.push(filtro.dataInicio);
  }
  if (filtro.dataFim) {
    condicoes.push("at.data <= ?");
    params.push(filtro.dataFim);
  }

  const where = condicoes.length ? `WHERE ${condicoes.join(" AND ")}` : "";

  return query<Atendimento>(
    `SELECT at.*, a.nome AS atendido_nome, a.codigo AS atendido_codigo, u.nome AS usuario_nome
     FROM atendimentos at
     JOIN atendidos a ON a.id = at.atendido_id
     LEFT JOIN usuarios u ON u.id = at.usuario_id
     ${where}
     ORDER BY at.data DESC, at.hora_inicio DESC
     LIMIT ?`,
    ...params,
    filtro.limite ?? 300,
  );
}

export function contarAtendimentosNoPeriodo(dataInicio: string, dataFim: string): number {
  return (
    queryOne<{ total: number }>(
      "SELECT COUNT(*) AS total FROM atendimentos WHERE data BETWEEN ? AND ?",
      dataInicio,
      dataFim,
    )?.total ?? 0
  );
}

/** Tempo medio de resposta a familias: horas entre o envio e a resposta registrada. */
export function tempoMedioRespostaHoras(): number {
  const media = queryOne<{ media: number | null }>(
    `SELECT AVG((julianday(respondido_em) - julianday(enviado_em)) * 24) AS media
     FROM comunicacoes_destinatarios
     WHERE enviado_em IS NOT NULL AND respondido_em IS NOT NULL`,
  )?.media;
  return media ? Math.round(media * 10) / 10 : 0;
}

/* -------------------------------------------------------------------------- */
/* Documentos                                                                   */
/* -------------------------------------------------------------------------- */

export function listarDocumentos(filtro: {
  entidadeTipo?: string;
  entidadeId?: number;
  busca?: string;
} = {}): Documento[] {
  const condicoes: string[] = [];
  const params: unknown[] = [];

  if (filtro.entidadeTipo && filtro.entidadeTipo !== "todos") {
    condicoes.push("d.entidade_tipo = ?");
    params.push(filtro.entidadeTipo);
  }
  if (filtro.entidadeId) {
    condicoes.push("d.entidade_id = ?");
    params.push(filtro.entidadeId);
  }
  if (filtro.busca?.trim()) {
    condicoes.push("d.titulo LIKE ?");
    params.push(`%${filtro.busca.trim()}%`);
  }

  const where = condicoes.length ? `WHERE ${condicoes.join(" AND ")}` : "";

  return query<Documento>(
    `SELECT d.*, u.nome AS usuario_nome,
            CASE d.entidade_tipo
              WHEN 'atendido' THEN (SELECT nome FROM atendidos WHERE id = d.entidade_id)
              ELSE NULL END AS entidade_nome
     FROM documentos d
     LEFT JOIN usuarios u ON u.id = d.usuario_id
     ${where}
     ORDER BY d.criado_em DESC
     LIMIT 300`,
    ...params,
  );
}

/* -------------------------------------------------------------------------- */
/* Busca global (problema: "tempo de busca" / duplicidade)                      */
/* -------------------------------------------------------------------------- */

export interface ResultadoBusca {
  tipo: "atendido" | "responsavel" | "documento";
  id: number;
  titulo: string;
  subtitulo: string;
  href: string;
}

export function buscaGlobal(termo: string): ResultadoBusca[] {
  const limpo = termo.trim();
  if (limpo.length < 2) return [];
  const like = `%${limpo}%`;
  const resultados: ResultadoBusca[] = [];

  for (const item of query<{
    id: number;
    nome: string;
    codigo: string;
    condicao: string;
    responsavel_nome: string | null;
  }>(
    `SELECT a.id, a.nome, a.codigo, a.condicao, r.nome AS responsavel_nome
     FROM atendidos a LEFT JOIN responsaveis r ON r.id = a.responsavel_id
     WHERE a.nome LIKE ? OR a.codigo LIKE ? OR a.cid LIKE ? OR r.nome LIKE ?
     LIMIT 8`,
    like,
    like,
    like,
    like,
  )) {
    resultados.push({
      tipo: "atendido",
      id: item.id,
      titulo: item.nome,
      subtitulo: `${item.codigo} · Responsável: ${item.responsavel_nome ?? "não informado"}`,
      href: `/atendidos/${item.id}`,
    });
  }

  for (const item of query<{ id: number; nome: string; telefone: string; vinculo: string }>(
    `SELECT id, nome, telefone, vinculo FROM responsaveis
     WHERE nome LIKE ? OR telefone LIKE ? LIMIT 6`,
    like,
    like,
  )) {
    resultados.push({
      tipo: "responsavel",
      id: item.id,
      titulo: item.nome,
      subtitulo: `Responsável · ${item.telefone}`,
      href: `/atendidos?responsavel=${item.id}`,
    });
  }

  for (const item of query<{ id: number; titulo: string; tipo: string | null }>(
    `SELECT id, titulo, tipo FROM documentos WHERE titulo LIKE ? LIMIT 6`,
    like,
  )) {
    resultados.push({
      tipo: "documento",
      id: item.id,
      titulo: item.titulo,
      subtitulo: `Documento · ${item.tipo ?? "sem tipo"}`,
      href: `/documentos?documento=${item.id}`,
    });
  }

  return resultados;
}

/** Agenda do dia: atendimentos + eventos, unificados. */
export function agendaDoDia(data = today()) {
  return {
    atendimentos: listarAtendimentos({ dataInicio: data, dataFim: data }),
    eventos: query<{
      id: number;
      titulo: string;
      tipo: string;
      data: string;
      hora_inicio: string | null;
      hora_fim: string | null;
      local: string | null;
      descricao: string | null;
    }>(
      `SELECT id, titulo, tipo, data, hora_inicio, hora_fim, local, descricao
       FROM eventos_agenda WHERE data = ? ORDER BY hora_inicio`,
      data,
    ),
  };
}
