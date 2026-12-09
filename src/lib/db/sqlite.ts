import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { SCHEMA_SQL } from "./schema";
import { resolverCandidatos, type CandidatoBanco } from "./caminho";
import type { Banco, ResultadoExecucao } from "./banco";

/**
 * Driver SQLite sobre o modulo nativo do Node (`node:sqlite`).
 *
 * Escolha de projeto: `node:sqlite` evita dependencias nativas (sem
 * compilacao, sem binarios) e permite rodar a APAE em um unico computador
 * com custo zero de servidor, coerente com a limitacao financeira apontada
 * no relatorio. O arquivo do banco e um unico arquivo, facil de copiar para
 * backup seguro.
 *
 * Regra de ouro desta camada: **um caminho de banco invalido nunca derruba o
 * sistema**. A conexao e resolvida por uma cadeia de candidatos (caminho
 * configurado -> `data/` -> temporario) e so o primeiro que abrir de verdade
 * e usado. A conexao tambem eLazy: o modulo pode ser importado sem tocar no
 * disco, de modo que login, pagina de erro e health check continuem
 * respondendo mesmo se o banco estiver indisponivel.
 */

/**
 * Abre um candidato: garante o diretorio, abre o arquivo, aplica os pragmas e
 * cria o esquema.
 *
 * Qualquer falha aqui (diretorio somente leitura, caminho invalido, arquivo
 * corrompido) e capturada por quem chama, que tenta o proximo candidato.
 */
export function abrirCandidato(candidato: CandidatoBanco): DatabaseSync {
  mkdirSync(path.dirname(candidato.caminho), { recursive: true });

  const db = new DatabaseSync(candidato.caminho);

  try {
    // WAL: leituras nao bloqueiam escritas (essencial com varios usuarios).
    // Alguns sistemas de arquivos (rede, tmpfs restrito) nao aceitam WAL; nesse
    // caso o modo TRUNCATE mantem o sistema funcionando.
    try {
      db.exec("PRAGMA journal_mode = WAL;");
    } catch {
      db.exec("PRAGMA journal_mode = TRUNCATE;");
    }

    db.exec("PRAGMA foreign_keys = ON;");
    db.exec("PRAGMA busy_timeout = 5000;");

    // O esquema e idempotente (CREATE TABLE IF NOT EXISTS) e o SQL vem embutido
    // no pacote de producao, sem depender de arquivo em disco.
    db.exec(SCHEMA_SQL);
  } catch (erro) {
    try {
      db.close();
    } catch {
      // Ignora: a falha original e a que importa.
    }
    throw erro;
  }

  return db;
}

/**
 * Abre o banco usando o primeiro caminho utilizavel da cadeia de candidatos.
 *
 * Em caso de falha total, a mensagem lista **todas** as tentativas — assim
 * ninguem precisa adivinhar qual caminho falhou e por que.
 */
export function abrirBanco(
  candidatos: CandidatoBanco[] = resolverCandidatos(),
): { db: DatabaseSync; candidato: CandidatoBanco } {
  const falhas: string[] = [];

  for (const candidato of candidatos) {
    try {
      const db = abrirCandidato(candidato);
      return { db, candidato };
    } catch (erro) {
      falhas.push(
        `${candidato.descricao} -> ${erro instanceof Error ? erro.message : "erro desconhecido"}`,
      );
    }
  }

  throw new Error(
    "Nao foi possivel abrir o banco de dados em nenhum caminho disponivel. " +
      `Tentativas: ${falhas.join(" | ")}. ` +
      "Verifique as permissoes de escrita ou defina VINCULO_DB_PATH para um caminho gravavel.",
  );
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

/** Banco SQLite implementando o contrato da camada de persistencia. */
export class BancoSqlite implements Banco {
  readonly driver = "sqlite" as const;

  private profundidade = 0;

  constructor(
    private readonly db: DatabaseSync,
    /** Candidato (caminho) efetivamente em uso. */
    readonly candidato: CandidatoBanco,
  ) {}

  async query<T = Record<string, unknown>>(sql: string, ...params: unknown[]): Promise<T[]> {
    const stmt = this.db.prepare(sql);
    const linhas = stmt.all(...(params as never[]));
    return linhas.map((linha) => paraObjetoComum<T>(linha));
  }

  async queryOne<T = Record<string, unknown>>(
    sql: string,
    ...params: unknown[]
  ): Promise<T | undefined> {
    const stmt = this.db.prepare(sql);
    const linha = stmt.get(...(params as never[]));
    return linha === undefined ? undefined : paraObjetoComum<T>(linha);
  }

  async run(sql: string, ...params: unknown[]): Promise<ResultadoExecucao> {
    const stmt = this.db.prepare(sql);
    const resultado = stmt.run(...(params as never[]));
    return {
      changes: Number(resultado.changes),
      lastInsertRowid: Number(resultado.lastInsertRowid),
    };
  }

  /**
   * Executa varias operacoes dentro de uma unica transacao.
   *
   * Aceita chamadas aninhadas: a transacao interna apenas participa da externa
   * (o COMMIT acontece no nivel mais alto), evitando o erro "cannot start a
   * transaction within a transaction".
   */
  async transaction<T>(fn: () => Promise<T>): Promise<T> {
    if (this.profundidade > 0) {
      this.profundidade += 1;
      try {
        return await fn();
      } finally {
        this.profundidade -= 1;
      }
    }

    this.db.exec("BEGIN");
    this.profundidade = 1;
    try {
      const resultado = await fn();
      this.db.exec("COMMIT");
      return resultado;
    } catch (erro) {
      try {
        this.db.exec("ROLLBACK");
      } catch {
        // Ignora: a transacao pode ja ter sido desfeita pelo proprio SQLite.
      }
      throw erro;
    } finally {
      this.profundidade = 0;
    }
  }

  async executar(sql: string): Promise<void> {
    this.db.exec(sql);
  }

  async fechar(): Promise<void> {
    this.db.close();
  }
}
