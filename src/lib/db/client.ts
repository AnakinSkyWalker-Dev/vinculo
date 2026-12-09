import { DatabaseSync } from "node:sqlite";
import { readFileSync, mkdirSync } from "node:fs";
import path from "node:path";

/**
 * Camada de persistencia sobre o SQLite embutido do Node (node:sqlite).
 *
 * Escolha de projeto: `node:sqlite` evita dependencias nativas (sem compilacao,
 * sem binaryarios) e permite rodar a APAE em um unico computador com custo
 * zero de servidor, coerente com a limitacao financeira apontada no
 * relatorio. O arquivo do banco e um unico arquivo, facil de copiar para
 * backup seguro.
 */

const DB_DIR = path.join(process.cwd(), "data");
const DB_PATH = process.env.VINCULO_DB_PATH ?? path.join(DB_DIR, "vinculo.db");

type GlobalWithDb = typeof globalThis & { __vinculoDb?: DatabaseSync };

function openDatabase(): DatabaseSync {
  const globalRef = globalThis as GlobalWithDb;
  if (globalRef.__vinculoDb) return globalRef.__vinculoDb;

  mkdirSync(path.dirname(DB_PATH), { recursive: true });

  const db = new DatabaseSync(DB_PATH);

  // WAL: leituras nao bloqueiam escritas (essencial com varios usuarios).
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA busy_timeout = 5000;");

  const schema = readFileSync(path.join(process.cwd(), "src", "lib", "db", "schema.sql"), "utf8");
  db.exec(schema);

  globalRef.__vinculoDb = db;
  return db;
}

/** Conexao singleton (sobrevive ao hot-reload do Next.js em dev). */
export const db: DatabaseSync = openDatabase();

export function getDbPath(): string {
  return DB_PATH;
}

/**
 * Converte uma linha do SQLite (objeto com prototipo nulo) em objeto comum.
 *
 * O node:sqlite devolve linhas com `Object.create(null)`. O React Server
 * Components recusa passar objetos com prototipo nulo para Client Components
 * ("Only plain objects... can be passed"), o que quebraria qualquer pagina
 * que entregue dados do banco a um componente interativo. Converter na
 * fronteira da camada de dados resolve o problema em um unico lugar.
 */
function paraObjetoComum<T>(linha: unknown): T {
  return { ...(linha as object) } as T;
}

/** Executa uma consulta que retorna multiplas linhas. */
export function query<T = Record<string, unknown>>(sql: string, ...params: unknown[]): T[] {
  const stmt = db.prepare(sql);
  const linhas = stmt.all(...(params as never[]));
  return linhas.map((linha) => paraObjetoComum<T>(linha));
}

/** Executa uma consulta que retorna a primeira linha (ou undefined). */
export function queryOne<T = Record<string, unknown>>(sql: string, ...params: unknown[]): T | undefined {
  const stmt = db.prepare(sql);
  const linha = stmt.get(...(params as never[]));
  return linha === undefined ? undefined : paraObjetoComum<T>(linha);
}

/** Executa INSERT/UPDATE/DELETE e retorna o `lastInsertRowid` quando aplicavel. */
export function run(sql: string, ...params: unknown[]): { changes: number; lastInsertRowid: number } {
  const stmt = db.prepare(sql);
  const result = stmt.run(...(params as never[]));
  return {
    changes: Number(result.changes),
    lastInsertRowid: Number(result.lastInsertRowid),
  };
}

/** Executa varias operacoes dentro de uma unica transacao. */
export function transaction<T>(fn: () => T): T {
  db.exec("BEGIN");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

/** Data/hora local em formato ISO curto (YYYY-MM-DD), usada em toda a base. */
export function today(): string {
  return new Date().toLocaleDateString("sv-SE");
}

/** Carimbo ISO completo para campos de auditoria. */
export function now(): string {
  return new Date().toISOString();
}
