/**
 * Contrato da camada de persistencia do Vínculo.
 *
 * O sistema fala com dois bancos:
 *
 * - **SQLite** (`node:sqlite`), na maquina da instituicao: um arquivo, sem
 *   servidor, sem licenca, offline por natureza;
 * - **PostgreSQL** (Neon), na nuvem: um banco gerenciado, com backup e
 *   acesso remoto, para o uso hospedado.
 *
 * A escolha e feita pela presenca de `DATABASE_URL` no ambiente. O codigo de
 * negocio nunca sabe qual dos dois esta em uso: ele apenas usa este
 * contrato.
 *
 * Todas as operacoes sao assincronas porque o PostgreSQL e acessado pela
 * rede. O SQLite mantem a mesma forma: a adaptacao fica no driver, e nao
 * espalhada pelo sistema.
 */

/** Banco em uso. */
export type DriverBanco = "sqlite" | "postgres";

/** Resultado de um INSERT/UPDATE/DELETE. */
export interface ResultadoExecucao {
  /** Quantidade de linhas afetadas. */
  changes: number;
  /**
   * Id gerado pelo banco no INSERT.
   *
   * No SQLite vem de `lastInsertRowid`. No PostgreSQL vem de `RETURNING id`.
   */
  lastInsertRowid: number;
}

/** Uma interface de banco de dados. */
export interface Banco {
  /** Qual driver esta em uso. */
  readonly driver: DriverBanco;

  /** Executa uma consulta que devolve varias linhas. */
  query<T = Record<string, unknown>>(sql: string, ...params: unknown[]): Promise<T[]>;

  /** Executa uma consulta que devolve a primeira linha (ou `undefined`). */
  queryOne<T = Record<string, unknown>>(sql: string, ...params: unknown[]): Promise<T | undefined>;

  /** Executa um INSERT/UPDATE/DELETE. */
  run(sql: string, ...params: unknown[]): Promise<ResultadoExecucao>;

  /**
   * Executa um conjunto de comandos como uma unica unidade.
   *
   * No SQLite, `BEGIN`/`COMMIT`. No PostgreSQL, os comandos sao enviados em
   * um unico lote transacional.
   */
  transaction<T>(fn: () => Promise<T>): Promise<T>;

  /** Executa um comando sem parametros (criacao de esquema, limpeza). */
  executar(sql: string): Promise<void>;

  /** Fecha a conexao. */
  fechar(): Promise<void>;
}
