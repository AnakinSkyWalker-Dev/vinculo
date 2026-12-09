import { traduzirComRetorno, traduzirSql } from "./dialeto";
import { SCHEMA_POSTGRES_SQL } from "./schema-postgres";
import type { Banco, ResultadoExecucao } from "./banco";

/**
 * Driver PostgreSQL.
 *
 * O driver nao conhece o SQL do sistema: ele apenas traduze o dialeto
 * (ver `./dialeto.ts`) e entrega os comandos ao executor, que sabe falar
 * com o banco concreto (Neon na nuvem, PGlite nos testes).
 *
 * O executor e a unica parte que depende da rede. Por isso a interface e
 * pequena: uma consulta, um lote e um comando sem parametros.
 */

/** Um comando pronto para o banco. */
export interface InstrucaoPostgres {
  sql: string;
  params: unknown[];
}

/** Resposta crua do banco, ainda sem conversao de tipos. */
export interface ResultadoBruto {
  /** Linhas retornadas. */
  linhas: unknown[];
  /** Metadados das colunas (nome e tipo). */
  campos: { nome: string; tipo: number }[];
  /** Quantidade de linhas afetadas. */
  afetadas: number;
}

/** Quem sabe falar com o PostgreSQL. */
export interface ExecutorPostgres {
  /** Executa um comando com parametros. */
  consultar(sql: string, params: unknown[]): Promise<ResultadoBruto>;
  /** Executa varios comandos em uma unica transacao. */
  lote(instrucoes: InstrucaoPostgres[]): Promise<ResultadoBruto[]>;
  /** Executa um comando sem parametros (pode conter varios comandos). */
  executar(sql: string): Promise<void>;
  /** Libera os recursos. */
  fechar(): Promise<void>;
}

/**
 * Tipos numericos que o PostgreSQL devolve como texto.
 *
 * `bigint` (20) e `numeric` (1700) sao devolvidos como string para nao
 * perder precisao. O sistema espera numeros — um `COUNT(*)` que voltasse
 * como texto seria concatenado em vez de somado. A conversao acontece aqui,
 * na fronteira do driver.
 */
const TIPOS_NUMERICOS = new Set([20, 1700]);

/** Converte as colunas numericas devolvidas como texto em numeros. */
function converterTipos(linhas: unknown[], campos: { nome: string; tipo: number }[]): unknown[] {
  if (linhas.length === 0 || campos.length === 0) return linhas;

  const indicesNumericos: number[] = [];
  campos.forEach((campo, indice) => {
    if (TIPOS_NUMERICOS.has(campo.tipo)) indicesNumericos.push(indice);
  });
  if (indicesNumericos.length === 0) return linhas;

  return linhas.map((linha) => {
    if (linha === null || typeof linha !== "object") return linha;
    const copia = { ...(linha as Record<string, unknown>) };
    for (const indice of indicesNumericos) {
      const valor = copia[campos[indice].nome];
      if (typeof valor === "string" && valor.trim() !== "") {
        copia[campos[indice].nome] = Number(valor);
      }
    }
    return copia;
  });
}

/**
 * Divide um SQL em comandos individuais.
 *
 * Necessario porque o protocolo de consulta parametrizada do PostgreSQL
 * aceita um comando por vez; o DDL do sistema tem varios.
 */
export function dividirComandos(sql: string): string[] {
  const comandos: string[] = [];
  let atual = "";
  let emTexto = false;

  for (let i = 0; i < sql.length; i += 1) {
    const caractere = sql[i];

    if (caractere === "'") {
      emTexto = !emTexto;
      atual += caractere;
      continue;
    }

    if (caractere === ";" && !emTexto) {
      if (atual.trim()) comandos.push(atual.trim());
      atual = "";
      continue;
    }

    atual += caractere;
  }

  if (atual.trim()) comandos.push(atual.trim());
  return comandos;
}

/** Banco PostgreSQL implementando o contrato da camada de persistencia. */
export class BancoPostgres implements Banco {
  readonly driver = "postgres" as const;

  /** Comandos acumulados durante uma transacao. */
  private acumulado: InstrucaoPostgres[] | null = null;

  constructor(private readonly executor: ExecutorPostgres) {}

  /** Cria o esquema (idempotente). */
  async inicializar(): Promise<void> {
    await this.executor.executar(SCHEMA_POSTGRES_SQL);
  }

  async query<T = Record<string, unknown>>(sql: string, ...params: unknown[]): Promise<T[]> {
    const resultado = await this.executor.consultar(traduzirSql(sql), params);
    return converterTipos(resultado.linhas, resultado.campos) as T[];
  }

  async queryOne<T = Record<string, unknown>>(
    sql: string,
    ...params: unknown[]
  ): Promise<T | undefined> {
    const linhas = await this.query<T>(sql, ...params);
    return linhas[0];
  }

  async run(sql: string, ...params: unknown[]): Promise<ResultadoExecucao> {
    const comando = traduzirComRetorno(sql);

    // Durante uma transacao os comandos ficam acumulados: sao enviados
    // juntos no fim, em um unico lote transacional.
    if (this.acumulado) {
      this.acumulado.push({ sql: comando, params });
      // O id gerado pelo banco so existe depois do lote: por isso o
      // resultado e provisorio. Quem precisar do id grava o registro
      // fora da transacao (ver `salvarComunicacao`).
      return { changes: 0, lastInsertRowid: 0 };
    }

    const resultado = await this.executor.consultar(comando, params);
    const linhas = converterTipos(resultado.linhas, resultado.campos);
    const primeiro = linhas[0] as { id?: unknown } | undefined;

    return {
      changes: resultado.afetadas,
      lastInsertRowid: Number(primeiro?.id ?? 0),
    };
  }

  /**
   * Executa varias operacoes dentro de uma unica transacao.
   *
   * No PostgreSQL accessed pela API HTTP nao existe sessao: cada comando
   * poderia ir para uma maquina diferente. Por isso os comandos sao
   * acumulados e enviados em um unico lote, que o banco executa dentro de
   * uma transacao — ou seja, todos entram ou nenhum entra.
   */
  async transaction<T>(fn: () => Promise<T>): Promise<T> {
    if (this.acumulado) {
      // Transacao aninhada: participa da transacao externa.
      return fn();
    }

    this.acumulado = [];
    try {
      const resultado = await fn();
      const lote = this.acumulado;
      this.acumulado = null;
      if (lote.length > 0) await this.executor.lote(lote);
      return resultado;
    } catch (erro) {
      this.acumulado = null;
      throw erro;
    }
  }

  async executar(sql: string): Promise<void> {
    await this.executor.executar(sql);
  }

  async fechar(): Promise<void> {
    await this.executor.fechar();
  }
}
