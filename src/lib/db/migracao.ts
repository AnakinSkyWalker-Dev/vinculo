/**
 * Copia dos dados de um banco para outro.
 *
 * Usado para levar os dados do SQLite da maquina da instituicao para o
 * PostgreSQL hospedado (Neon). A logica fica aqui, separada do comando de
 * linha, para que possa ser verificada em teste sem depender da nuvem: o
 * teste roda a mesma funcao com um PostgreSQL de verdade (PGlite) no lugar
 * do Neon.
 *
 * Regras:
 *
 * - a copia segue a ordem das dependencias (pai antes do filho), para que a
 *   chave estrangeira seja satisfeita na hora do INSERT;
 * - as chaves originais sao preservadas, para que as relacoes entre os
 *   registros continuem valendo;
 * - por isso, ao final, as sequencias de identidade do PostgreSQL sao
 *   reajustadas: sem isso, o proximo registro receberia um id que ja existe;
 * - a tabela `sessoes` nao e copiada (sao credenciais temporarias).
 */
import type { Banco } from "./banco";

/**
 * Ordem de copia: cada tabela vem depois das tabelas que ela referencia.
 *
 * A ordem e a mesma usada em `scripts/limpeza.ts`, ao contrario.
 */
export const ORDEM_COPIA = [
  "usuarios",
  "responsaveis",
  "atendidos",
  "atendimentos",
  "documentos",
  "doacoes",
  "despesas",
  "itens_estoque",
  "movimentos_estoque",
  "eventos_agenda",
  "templates",
  "comunicacoes",
  "comunicacoes_destinatarios",
  "indicadores_linha_base",
  "avaliacoes_satisfacao",
  "auditoria",
  "backups",
] as const;

/** Tabelas que nao sao copiadas. */
export const TABELAS_IGNORADAS = new Set(["sessoes"]);

/** Quantidade de linhas por INSERT (cada lote vira um comando). */
const TAMANHO_LOTE = 200;

/** Resultado da migracao. */
export interface ResultadoMigracao {
  /** Quantidade de linhas copiadas, por tabela. */
  tabelas: Record<string, number>;
  /** Total de linhas copiadas. */
  total: number;
  /** Tabelas ignoradas por ja terem dados no destino. */
  ignoradas: string[];
  /** Tabelas que nao existem na origem. */
  ausentes: string[];
}

/** Opcoes da migracao. */
export interface OpcoesMigracao {
  /**
   * Apaga o conteudo do destino antes de copiar.
   *
   * Sem esta opcao, uma tabela que ja tenha dados no destino e preservada
   * (e ignorada na copia) — o que evita sobrescrever o que ja existe.
   */
  forcar?: boolean;
}

/** Conta as linhas de uma tabela, devolvendo 0 quando ela nao existe. */
async function contar(banco: Banco, tabela: string): Promise<number | null> {
  try {
    const linha = await banco.queryOne<{ n: number }>(`SELECT COUNT(*) AS n FROM ${tabela}`);
    return Number(linha?.n ?? 0);
  } catch {
    return null;
  }
}

/**
 * Ajusta as sequencias de identidade do PostgreSQL.
 *
 * As chaves foram copiadas com os valores originais (para preservar as
 * relacoes), mas o PostgreSQL nao sabe disso: o contador da sequencia
 * continuaria no zero e o proximo INSERT colidiria com um id existente.
 */
export async function ajustarSequencias(destino: Banco): Promise<void> {
  if (destino.driver !== "postgres") return;

  for (const tabela of ORDEM_COPIA) {
    await destino.query(
      `SELECT setval(pg_get_serial_sequence('${tabela}', 'id'), ` +
        `COALESCE((SELECT MAX(id) FROM ${tabela}), 1), true)`,
    );
  }
}

/**
 * Copia os dados da origem para o destino.
 *
 * O destino precisa ter o esquema criado antes (o driver Postgres cria ao
 * inicializar).
 */
export async function migrarDados(
  origem: Banco,
  destino: Banco,
  opcoes: OpcoesMigracao = {},
): Promise<ResultadoMigracao> {
  const resultado: ResultadoMigracao = {
    tabelas: {},
    total: 0,
    ignoradas: [],
    ausentes: [],
  };

  for (const tabela of ORDEM_COPIA) {
    if (TABELAS_IGNORADAS.has(tabela)) continue;

    const totalOrigem = await contar(origem, tabela);
    if (totalOrigem === null) {
      resultado.ausentes.push(tabela);
      continue;
    }

    if (totalOrigem === 0) continue;

    const totalDestino = await contar(destino, tabela);
    if (totalDestino === null) {
      throw new Error(
        `A tabela "${tabela}" nao existe no banco de destino. ` +
          "Crie o esquema antes de migrar (o driver Postgres faz isso ao inicializar).",
      );
    }

    if (totalDestino > 0 && !opcoes.forcar) {
      resultado.ignoradas.push(tabela);
      continue;
    }

    const linhas = await origem.query<Record<string, unknown>>(`SELECT * FROM ${tabela}`);
    if (linhas.length === 0) continue;

    const colunas = Object.keys(linhas[0]);
    const marcadores = colunas.map(() => "?").join(", ");

    for (let inicio = 0; inicio < linhas.length; inicio += TAMANHO_LOTE) {
      const lote = linhas.slice(inicio, inicio + TAMANHO_LOTE);
      const valores = lote.map(() => `(${marcadores})`).join(", ");
      const parametros = lote.flatMap((linha) => colunas.map((coluna) => linha[coluna]));

      await destino.transaction(async () => {
        await destino.run(
          `INSERT INTO ${tabela} (${colunas.join(", ")}) VALUES ${valores}`,
          ...parametros,
        );
      });
    }

    resultado.tabelas[tabela] = linhas.length;
    resultado.total += linhas.length;
  }

  await ajustarSequencias(destino);

  return resultado;
}
