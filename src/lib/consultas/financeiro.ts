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

/**
 * Arredonda um valor monetario para duas casas.
 *
 * A soma de valores de ponto flutuante acumula residuo (0,1 + 0,2 = 0,3000...).
 * O arredondamento aqui mantem os totais iguais aos que a pessoa espera ver.
 */
function arredondar(valor: number): number {
  return Math.round(valor * 100) / 100;
}

/* -------------------------------------------------------------------------- */
/* Doações                                                                     */
/* -------------------------------------------------------------------------- */

export async function listarDoacoes(filtro: {
  tipo?: string;
  status?: string;
  dataInicio?: string;
  dataFim?: string;
  busca?: string;
} = {}): Promise<Doacao[]> {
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

export async function totaisDoacoes(dataInicio?: string, dataFim?: string) {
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
  const linha = await queryOne<{ total: number; financeira: number; count: number }>(
    `SELECT COUNT(*) AS count,
            COALESCE(SUM(valor), 0) AS total,
            COALESCE(SUM(CASE WHEN tipo = 'financeira' THEN valor ELSE 0 END), 0) AS financeira
     FROM doacoes ${where}`,
    ...params,
  );
  return {
    total: arredondar(Number(linha?.total ?? 0)),
    financeira: arredondar(Number(linha?.financeira ?? 0)),
    quantidade: Number(linha?.count ?? 0),
  };
}

/* -------------------------------------------------------------------------- */
/* Despesas                                                                     */
/* -------------------------------------------------------------------------- */

export async function listarDespesas(filtro: {
  categoria?: string;
  status?: string;
  dataInicio?: string;
  dataFim?: string;
  busca?: string;
} = {}): Promise<Despesa[]> {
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

export async function totaisDespesas(dataInicio?: string, dataFim?: string) {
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
  const linha = await queryOne<{ total: number; count: number }>(
    `SELECT COUNT(*) AS count, COALESCE(SUM(valor), 0) AS total FROM despesas ${where}`,
    ...params,
  );
  return {
    total: arredondar(Number(linha?.total ?? 0)),
    quantidade: Number(linha?.count ?? 0),
  };
}

/** Despesas agrupadas por categoria (visao de prestacao de contas). */
export async function despesasPorCategoria(dataInicio?: string, dataFim?: string) {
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
     GROUP BY categoria ORDER BY total DESC, categoria`,
    ...params,
  );
}

/** Doacoes agrupadas por forma/tipo (visao de prestacao de contas). */
export async function doacoesPorTipo(dataInicio?: string, dataFim?: string) {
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
     GROUP BY tipo ORDER BY total DESC, tipo`,
    ...params,
  );
}

/** Saldo do periodo = doacoes totais - despesas totais. */
export async function saldoPeriodo(dataInicio: string, dataFim: string) {
  const entradas = (await totaisDoacoes(dataInicio, dataFim)).total;
  const saidas = (await totaisDespesas(dataInicio, dataFim)).total;
  return { entradas, saidas, saldo: arredondar(entradas - saidas) };
}

/* -------------------------------------------------------------------------- */
/* Estoque                                                                      */
/* -------------------------------------------------------------------------- */

export async function listarEstoque(): Promise<ItemEstoque[]> {
  return query<ItemEstoque>(
    `SELECT i.*, COALESCE(t.quantidade_atual, 0) AS quantidade_atual
     FROM itens_estoque i
     LEFT JOIN (
       SELECT item_id, SUM(CASE WHEN tipo = 'entrada' THEN quantidade ELSE -quantidade END) AS quantidade_atual
       FROM movimentos_estoque
       GROUP BY item_id
     ) t ON t.item_id = i.id
     ORDER BY i.nome, i.id`,
  );
}

export async function itensEmAlerta(): Promise<ItemEstoque[]> {
  const itens = await listarEstoque();
  return itens.filter((item) => (item.quantidade_atual ?? 0) <= item.quantidade_minima);
}

export async function listarMovimentos(filtro: { itemId?: number; limite?: number } = {}): Promise<MovimentoEstoque[]> {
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
export async function totalItensEmEstoque(): Promise<number> {
  return Number(
    (await queryOne<{ total: number }>(
      `SELECT COALESCE(SUM(CASE WHEN m.tipo = 'entrada' THEN m.quantidade ELSE -m.quantidade END), 0) AS total
       FROM movimentos_estoque m`,
    ))?.total ?? 0,
  );
}
