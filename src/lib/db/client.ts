import { DatabaseSync } from "node:sqlite";
import { mkdirSync, writeFileSync, unlinkSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { SCHEMA_SQL } from "./schema";
import { DB_PATH as DB_PATH_CONFIGURADO } from "@/lib/env";

/**
 * Camada de persistencia sobre o SQLite embutido do Node (node:sqlite).
 *
 * Escolha de projeto: `node:sqlite` evita dependencias nativas (sem compilacao,
 * sem binaryarios) e permite rodar a APAE em um unico computador com custo
 * zero de servidor, coerente com a limitacao financeira apontada no
 * relatorio. O arquivo do banco e um unico arquivo, facil de copiar para
 * backup seguro.
 *
 * Sobre o armazenamento: o banco vive em um arquivo. Em uma maquina da
 * instituição (producao real) ele fica em `data/vinculo.db`, no mesmo disco
 * do sistema. Em plataformas serverless (Vercel) o diretorio do projeto e
 * somente leitura e nao ha disco persistente, entao o sistema cai
 * automaticamente para o diretorio temporario (`/tmp`) e sinaliza o modo
 * efemero — os dados nao sobrevivem a um novo deploy. Para producao com
 * dados persistentes na Vercel, aponte `VINCULO_DB_PATH` para um volume
 * montado ou adote um banco gerenciado.
 */

type GlobalWithDb = typeof globalThis & {
  __vinculoDb?: DatabaseSync;
  __vinculoDbEfemero?: boolean;
  __vinculoProfundidadeTransacao?: number;
};

/** Diretorio padrao do banco: `data/` dentro da raiz do projeto. */
const DIR_PADRAO = path.join(process.cwd(), "data");

/** Nome do arquivo do banco. */
const ARQUIVO_BANCO = "vinculo.db";

/**
 * Verifica se um diretorio pode ser criado e gravado.
 *
 * Em ambiente somente leitura (funcoes serverless) a criacao falha; nesse
 * caso usamos o diretorio temporario do sistema.
 */
function podeGravar(diretorio: string): boolean {
  try {
    mkdirSync(diretorio, { recursive: true });
    const teste = path.join(diretorio, ".vinculo-teste-escrita");
    writeFileSync(teste, "");
    unlinkSync(teste);
    return true;
  } catch {
    return false;
  }
}

/** Resolve o caminho do banco e se ele esta em armazenamento efemero. */
function resolverBanco(): { caminho: string; efemero: boolean } {
  if (DB_PATH_CONFIGURADO) {
    const configurado = path.isAbsolute(DB_PATH_CONFIGURADO)
      ? DB_PATH_CONFIGURADO
      : path.join(process.cwd(), DB_PATH_CONFIGURADO);
    return { caminho: configurado, efemero: false };
  }

  const padrao = path.join(DIR_PADRAO, ARQUIVO_BANCO);
  if (podeGravar(DIR_PADRAO)) return { caminho: padrao, efemero: false };

  const temporario = path.join(os.tmpdir(), "vinculo");
  return { caminho: path.join(temporario, ARQUIVO_BANCO), efemero: true };
}

const resolucao = resolverBanco();

/** Caminho absoluto do arquivo do banco em uso. */
const DB_PATH = resolucao.caminho;

function openDatabase(): DatabaseSync {
  const globalRef = globalThis as GlobalWithDb;
  if (globalRef.__vinculoDb) return globalRef.__vinculoDb;

  try {
    mkdirSync(path.dirname(DB_PATH), { recursive: true });
  } catch (erro) {
    throw new Error(
      `Nao foi possivel preparar o diretorio do banco (${path.dirname(DB_PATH)}): ` +
        `${erro instanceof Error ? erro.message : "erro desconhecido"}. ` +
        `Defina VINCULO_DB_PATH para um caminho gravavel.`,
      { cause: erro },
    );
  }

  const db = new DatabaseSync(DB_PATH);

  // WAL: leituras nao bloqueiam escritas (essencial com varios usuarios).
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA busy_timeout = 5000;");

  // O esquema e idempotente (CREATE TABLE IF NOT EXISTS) e o SQL vem embutido
  // no pacote de producao, sem depender de arquivo em disco.
  db.exec(SCHEMA_SQL);

  globalRef.__vinculoDb = db;
  globalRef.__vinculoDbEfemero = resolucao.efemero;
  return db;
}

/** Conexao singleton (sobrevive ao hot-reload do Next.js em dev). */
export const db: DatabaseSync = openDatabase();

/** Caminho do arquivo do banco em uso. */
export function getDbPath(): string {
  return DB_PATH;
}

/**
 * Indica que o banco esta em armazenamento efemero (sem persistencia entre
 * deploys). A interface usa isso para avisar a equipe antes que dados reais
 * sejam digitados e perdidos.
 */
export function dbEhEfemero(): boolean {
  const globalRef = globalThis as GlobalWithDb;
  return globalRef.__vinculoDbEfemero ?? resolucao.efemero;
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

/**
 * Executa varias operacoes dentro de uma unica transacao.
 *
 * Aceita chamadas aninhadas: a transacao interna apenas participa da externa
 * (o COMMIT acontece no nivel mais alto), evitando o erro "cannot start a
 * transaction within a transaction".
 */
export function transaction<T>(fn: () => T): T {
  const globalRef = globalThis as GlobalWithDb;
  const profundidade = globalRef.__vinculoProfundidadeTransacao ?? 0;

  if (profundidade > 0) {
    globalRef.__vinculoProfundidadeTransacao = profundidade + 1;
    try {
      return fn();
    } finally {
      globalRef.__vinculoProfundidadeTransacao = profundidade;
    }
  }

  db.exec("BEGIN");
  globalRef.__vinculoProfundidadeTransacao = 1;
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // Ignora: a transacao pode ja ter sido desfeita pelo proprio SQLite.
    }
    throw error;
  } finally {
    globalRef.__vinculoProfundidadeTransacao = 0;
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
