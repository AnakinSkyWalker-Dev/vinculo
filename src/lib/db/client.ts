import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { SCHEMA_SQL } from "./schema";
import { semearBaseDemonstracao } from "./demo";
import { DB_PATH as DB_PATH_CONFIGURADO, ADMIN_INICIAL_SENHA, SEMEAR_DEMO } from "@/lib/env";
import { gerarHashSenha } from "@/lib/auth/senha";
import { resolverCandidatos, type CandidatoBanco, type OrigemBanco } from "./caminho";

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
 * instituicao (producao real) ele fica em `data/vinculo.db`, no mesmo disco
 * do sistema. Em plataformas serverless (Vercel) o diretorio do projeto e
 * somente leitura e nao ha disco persistente, entao o sistema cai
 * automaticamente para o diretorio temporario (`/tmp`) e sinaliza o modo
 * efemero — os dados nao sobrevivem a um novo deploy. Para producao com
 * dados persistentes na Vercel, aponte `VINCULO_DB_PATH` para um volume
 * montado ou adote um banco gerenciado.
 *
 * Regra de ouro desta camada: **um caminho de banco invalido nunca derruba o
 * sistema**. A conexao e resolvida por uma cadeia de candidatos (caminho
 * configurado -> `data/` -> temporario) e so o primeiro que abrir de verdade
 * e usado. A conexao tambem eLazy: o modulo pode ser importado sem tocar no
 * disco, de modo que login, pagina de erro e health check continuem
 * respondendo mesmo se o banco estiver indisponivel.
 */

type GlobalWithDb = typeof globalThis & {
  __vinculoDb?: DatabaseSync;
  __vinculoCandidato?: CandidatoBanco;
  __vinculoProfundidadeTransacao?: number;
};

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
  candidatos: CandidatoBanco[] = resolverCandidatos({ dbPath: DB_PATH_CONFIGURADO }),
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
 * Semeia os dados de demonstracao quando o banco nasce vazio.
 *
 * Regra: em armazenamento efemero (serverless) o banco e recriado a cada
 * deploy, e sem os dados de demonstracao a apresentacao mostraria um sistema
 * vazio. `VINCULO_SEMEAR_DEMO=true`|`false` força ou impede a semeadura; sem
 * a variavel, ela acontece apenas quando o armazenamento e efemero.
 *
 * Os usuarios de demonstracao recebem a mesma senha do usuario inicial
 * (`VINCULO_ADMIN_SENHA`), para que a equipe entre sem precisar de outra
 * credencial.
 */
function semearDemoSeAplicavel(): void {
  try {
    const regra = SEMEAR_DEMO;
    const permitido = regra === "true" ? true : regra === "false" ? false : dbEhEfemero();
    if (!permitido) return;

    const senha = ADMIN_INICIAL_SENHA;
    if (!senha || senha.length < 8) return;

    const existentes = queryOne<{ n: number }>("SELECT COUNT(*) AS n FROM atendidos")?.n ?? 0;
    if (existentes > 0) return;

    const resumo = semearBaseDemonstracao(run, gerarHashSenha(senha));
    console.warn(
      `[vinculo] Dados de demonstracao inseridos: ${resumo.atendidos} atendidos, ` +
        `${resumo.atendimentos} atendimentos, ${resumo.usuarios} usuarios.`,
    );
  } catch (erro) {
    console.warn(
      `[vinculo] Nao foi possivel semear os dados de demonstracao: ${
        erro instanceof Error ? erro.message : "erro desconhecido"
      }`,
    );
  }
}

/**
 * Devolve a conexao aberta, abrindo-a no primeiro uso.
 *
 * Fica em `globalThis` para sobreviver ao hot-reload do Next.js em
 * desenvolvimento e para reaproveitar a mesma conexao dentro de uma instancia
 * serverless.
 */
function conexao(): DatabaseSync {
  const globalRef = globalThis as GlobalWithDb;
  if (globalRef.__vinculoDb) return globalRef.__vinculoDb;

  const { db, candidato } = abrirBanco();
  globalRef.__vinculoDb = db;
  globalRef.__vinculoCandidato = candidato;

  if (candidato.origem === "temporario") {
    console.warn(
      `[vinculo] Banco em armazenamento efemero (${candidato.caminho}). ` +
        "Os dados nao sobrevivem a um novo deploy.",
    );
  } else {
    console.warn(`[vinculo] Banco aberto em ${candidato.caminho} (${candidato.origem}).`);
  }

  // A semeadura usa `run()`, que passa pela conexao ja registrada acima.
  semearDemoSeAplicavel();

  return db;
}

/**
 * Conexao com o banco.
 *
 * É um `Proxy` sobre a conexao real: nada e aberto ate a primeira consulta.
 * Se o banco estiver indisponivel, o erro aparece na consulta (e a pagina de
 * erro do Next.js mostra uma mensagem amigavel) em vez de derrubar o modulo
 * inteiro — o que fazia a tela de login e o health check cairem junto.
 */
export const db: DatabaseSync = new Proxy({} as DatabaseSync, {
  get(_alvo, propriedade) {
    const real = conexao() as unknown as Record<string | symbol, unknown>;
    const valor = real[propriedade];
    return typeof valor === "function" ? valor.bind(real) : valor;
  },
}) as DatabaseSync;

/**
 * Candidato efetivamente em uso (undefined enquanto o banco nao abriu).
 *
 * Passa por uma funcao para o TypeScript nao estreitar o tipo do global
 * depois do primeiro acesso.
 */
function candidatoAtual(): CandidatoBanco | undefined {
  return (globalThis as GlobalWithDb).__vinculoCandidato;
}

/**
 * Caminho absoluto do arquivo do banco em uso.
 *
 * Abre a conexao se ainda nao estiver aberta, para que o caminho informado
 * seja sempre o caminho real do arquivo.
 */
export function getDbPath(): string {
  conexao();
  return candidatoAtual()?.caminho ?? "";
}

/**
 * Indica que o banco esta em armazenamento efemero (sem persistencia entre
 * deploys). A interface usa isso para avisar a equipe antes que dados reais
 * sejam digitados e perdidos.
 */
export function dbEhEfemero(): boolean {
  const candidato = candidatoAtual();
  if (candidato) return candidato.efemero;

  try {
    conexao();
    return candidatoAtual()?.efemero ?? true;
  } catch {
    // Sem banco nao ha persistencia a prometer: assume efemero.
    return true;
  }
}

/**
 * De onde veio o caminho do banco em uso ("configurado", "data" ou
 * "temporario"). Usado no health check para diagnosticar implantacoes.
 */
export function origemBanco(): OrigemBanco | "indisponivel" {
  const candidato = candidatoAtual();
  if (candidato) return candidato.origem;

  try {
    conexao();
    return candidatoAtual()?.origem ?? "indisponivel";
  } catch {
    return "indisponivel";
  }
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
    const resultado = fn();
    db.exec("COMMIT");
    return resultado;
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
