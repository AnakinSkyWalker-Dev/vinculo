import { query, queryOne } from "@/lib/db/client";

/* -------------------------------------------------------------------------- */
/* Tipos                                                                       */
/* -------------------------------------------------------------------------- */

export interface Doacao {
  id: number;
  tipo: string;
  doador_nome: string;
  doador_tipo: string;
  documento: string | null;
  contato: string | null;
  valor: number;
  descricao: string | null;
  data: string;
  forma: string | null;
  status: string;
  usuario_id: number | null;
  criado_em: string;
  usuario_nome?: string | null;
}

export interface Despesa {
  id: number;
  descricao: string;
  categoria: string;
  valor: number;
  data: string;
  forma_pagamento: string | null;
  fornecedor: string | null;
  documento: string | null;
  status: string;
  responsavel_id: number | null;
  criado_em: string;
  responsavel_nome?: string | null;
}

export interface ItemEstoque {
  id: number;
  nome: string;
  categoria: string;
  unidade: string;
  quantidade_minima: number;
  criado_em: string;
  quantidade_atual?: number;
  em_alerta?: boolean;
}

export interface MovimentoEstoque {
  id: number;
  item_id: number;
  tipo: string;
  quantidade: number;
  origem: string | null;
  doacao_id: number | null;
  despesa_id: number | null;
  usuario_id: number | null;
  data: string;
  observacao: string | null;
  criado_em: string;
  item_nome?: string;
  item_unidade?: string;
  usuario_nome?: string | null;
}

/* -------------------------------------------------------------------------- */
/* Doações                                                                     */
/* -------------------------------------------------------------------------- */

export function listarDoacoes(filtro: {
  tipo?: string;
  status?: string;
  dataInicio?: string;
  dataFim?: string;
  busca?: string;
} = {}): Doacao[] {
  const condicoes: string[] = [];
  const params: unknown[] = [];

  if (filtro.tipo && filtro.tipo !== "todos") {
    condicoes.push("d.tipo = ?");
    params.push(filtro.tipo);
  }
  if (filtro.status && filtro.status !== "todos") {
    condicoes.push("d.status = ?");
    params.push(filtro.status);
  }
  if (filtro.dataInicio) {
    condicoes.push("d.data >= ?");
    params.push(filtro.dataInicio);
  }
  if (filtro.dataFim) {
    condicoes.push("d.data <= ?");
    params.push(filtro.dataFim);
  }
  if (filtro.busca?.trim()) {
    condicoes.push("(d.doador_nome LIKE ? OR d.descricao LIKE ? OR d.documento LIKE ?)");
    const like = `%${filtro.busca.trim()}%`;
    params.push(like, like, like);
  }

  const where = condicoes.length ? `WHERE ${condicoes.join(" AND ")}` : "";

  return query<Doacao>(
    `SELECT d.*, u.nome AS usuario_nome
     FROM doacoes d LEFT JOIN usuarios u ON u.id = d.usuario_id
     ${where}
     ORDER BY d.data DESC, d.id DESC
     LIMIT 300`,
    ...params,
  );
}

export function totaisDoacoes(dataInicio?: string, dataFim?: string) {
  const condicoes = ["status <> 'anulada'"];
  const params: unknown[] = [];
  if (dataInicio) {
    condicoes.push("data >= ?");
    params.push(dataInicio);
  }
  if (dataFim) {
    condicoes.push("data <= ?");
    params.push(dataFim);
  }
  const where = `WHERE ${condicoes.join(" AND ")}`;
  const linha = queryOne<{ total: number; financeira: number; count: number }>(
    `SELECT COUNT(*) AS count,
            COALESCE(SUM(valor), 0) AS total,
            COALESCE(SUM(CASE WHEN tipo = 'financeira' THEN valor ELSE 0 END), 0) AS financeira
     FROM doacoes ${where}`,
    ...params,
  );
  return {
    total: linha?.total ?? 0,
    financeira: linha?.financeira ?? 0,
    quantidade: linha?.count ?? 0,
  };
}

/* -------------------------------------------------------------------------- */
/* Despesas                                                                     */
/* -------------------------------------------------------------------------- */

export function listarDespesas(filtro: {
  categoria?: string;
  status?: string;
  dataInicio?: string;
  dataFim?: string;
  busca?: string;
} = {}): Despesa[] {
  const condicoes: string[] = [];
  const params: unknown[] = [];

  if (filtro.categoria && filtro.categoria !== "todos") {
    condicoes.push("d.categoria = ?");
    params.push(filtro.categoria);
  }
  if (filtro.status && filtro.status !== "todos") {
    condicoes.push("d.status = ?");
    params.push(filtro.status);
  }
  if (filtro.dataInicio) {
    condicoes.push("d.data >= ?");
    params.push(filtro.dataInicio);
  }
  if (filtro.dataFim) {
    condicoes.push("d.data <= ?");
    params.push(filtro.dataFim);
  }
  if (filtro.busca?.trim()) {
    condicoes.push("(d.descricao LIKE ? OR d.fornecedor LIKE ? OR d.documento LIKE ?)");
    const like = `%${filtro.busca.trim()}%`;
    params.push(like, like, like);
  }

  const where = condicoes.length ? `WHERE ${condicoes.join(" AND ")}` : "";

  return query<Despesa>(
    `SELECT d.*, u.nome AS responsavel_nome
     FROM despesas d LEFT JOIN usuarios u ON u.id = d.responsavel_id
     ${where}
     ORDER BY d.data DESC, d.id DESC
     LIMIT 300`,
    ...params,
  );
}

export function totaisDespesas(dataInicio?: string, dataFim?: string) {
  const condicoes = ["status <> 'anulada'"];
  const params: unknown[] = [];
  if (dataInicio) {
    condicoes.push("data >= ?");
    params.push(dataInicio);
  }
  if (dataFim) {
    condicoes.push("data <= ?");
    params.push(dataFim);
  }
  const where = `WHERE ${condicoes.join(" AND ")}`;
  const linha = queryOne<{ total: number; count: number }>(
    `SELECT COUNT(*) AS count, COALESCE(SUM(valor), 0) AS total FROM despesas ${where}`,
    ...params,
  );
  return { total: linha?.total ?? 0, quantidade: linha?.count ?? 0 };
}

/** Despesas agrupadas por categoria (visao de prestacao de contas). */
export function despesasPorCategoria(dataInicio?: string, dataFim?: string) {
  const condicoes = ["status <> 'anulada'"];
  const params: unknown[] = [];
  if (dataInicio) {
    condicoes.push("data >= ?");
    params.push(dataInicio);
  }
  if (dataFim) {
    condicoes.push("data <= ?");
    params.push(dataFim);
  }
  return query<{ categoria: string; total: number; quantidade: number }>(
    `SELECT categoria, COALESCE(SUM(valor), 0) AS total, COUNT(*) AS quantidade
     FROM despesas WHERE ${condicoes.join(" AND ")}
     GROUP BY categoria ORDER BY total DESC`,
    ...params,
  );
}

/** Doacoes agrupadas por forma/tipo (visao de prestacao de contas). */
export function doacoesPorTipo(dataInicio?: string, dataFim?: string) {
  const condicoes = ["status <> 'anulada'"];
  const params: unknown[] = [];
  if (dataInicio) {
    condicoes.push("data >= ?");
    params.push(dataInicio);
  }
  if (dataFim) {
    condicoes.push("data <= ?");
    params.push(dataFim);
  }
  return query<{ tipo: string; total: number; quantidade: number }>(
    `SELECT tipo, COALESCE(SUM(valor), 0) AS total, COUNT(*) AS quantidade
     FROM doacoes WHERE ${condicoes.join(" AND ")}
     GROUP BY tipo ORDER BY total DESC`,
    ...params,
  );
}

/** Saldo do periodo = doacoes totais - despesas totais. */
export function saldoPeriodo(dataInicio: string, dataFim: string) {
  const entradas = totaisDoacoes(dataInicio, dataFim).total;
  const saidas = totaisDespesas(dataInicio, dataFim).total;
  return { entradas, saidas, saldo: entradas - saidas };
}

/* -------------------------------------------------------------------------- */
/* Estoque                                                                      */
/* -------------------------------------------------------------------------- */

export function listarEstoque(): ItemEstoque[] {
  return query<ItemEstoque>(
    `SELECT i.*,
            COALESCE(SUM(CASE WHEN m.tipo = 'entrada' THEN m.quantidade ELSE -m.quantidade END), 0) AS quantidade_atual
     FROM itens_estoque i
     LEFT JOIN movimentos_estoque m ON m.item_id = i.id
     GROUP BY i.id
     ORDER BY i.nome`,
  );
}

export function itemEstoque(id: number): ItemEstoque | undefined {
  return queryOne<ItemEstoque>(
    `SELECT i.*,
            COALESCE(SUM(CASE WHEN m.tipo = 'entrada' THEN m.quantidade ELSE -m.quantidade END), 0) AS quantidade_atual
     FROM itens_estoque i
     LEFT JOIN movimentos_estoque m ON m.item_id = i.id
     WHERE i.id = ? GROUP BY i.id`,
    id,
  );
}

export function itensEmAlerta(): ItemEstoque[] {
  return listarEstoque().filter(
    (item) => (item.quantidade_atual ?? 0) <= item.quantidade_minima,
  );
}

export function listarMovimentos(filtro: { itemId?: number; limite?: number } = {}): MovimentoEstoque[] {
  const condicoes: string[] = [];
  const params: unknown[] = [];
  if (filtro.itemId) {
    condicoes.push("m.item_id = ?");
    params.push(filtro.itemId);
  }
  const where = condicoes.length ? `WHERE ${condicoes.join(" AND ")}` : "";
  return query<MovimentoEstoque>(
    `SELECT m.*, i.nome AS item_nome, i.unidade AS item_unidade, u.nome AS usuario_nome
     FROM movimentos_estoque m
     JOIN itens_estoque i ON i.id = m.item_id
     LEFT JOIN usuarios u ON u.id = m.usuario_id
     ${where}
     ORDER BY m.data DESC, m.id DESC
     LIMIT ?`,
    ...params,
    filtro.limite ?? 200,
  );
}

/**
 * Quantidade total de itens em estoque (soma de entradas menos saidas).
 * O sistema nao controla custo unitario por item: a valoracao financeira
 * oficial permanece a cargo da administracao da instituicao.
 */
export function totalItensEmEstoque(): number {
  return (
    queryOne<{ total: number }>(
      `SELECT COALESCE(SUM(CASE WHEN m.tipo = 'entrada' THEN m.quantidade ELSE -m.quantidade END), 0) AS total
       FROM movimentos_estoque m`,
    )?.total ?? 0
  );
}
