import { DATABASE_URL, DB_PATH } from "@/lib/env";
import { BancoSqlite, abrirBanco } from "./sqlite";
import { BancoPostgres } from "./postgres";
import { criarExecutorNeon } from "./neon";
import { resolverCandidatos, type CandidatoBanco, type OrigemBanco } from "./caminho";
import type { Banco, DriverBanco, ResultadoExecucao } from "./banco";

/**
 * Fachada da camada de dados.
 *
 * O sistema tem dois bancos e uma unica porta de entrada:
 *
 * - com `DATABASE_URL` no ambiente, o sistema usa **PostgreSQL** (Neon),
 *   que e o modo de producao hospedada;
 * - sem ela, o sistema usa o **SQLite** da maquina da instituicao, um
 *   arquivo unico, sem servidor e offline por natureza.
 *
 * A escolha acontece na primeira consulta e vale para toda a vida do
 * processo. O codigo de negocio apenas chama `query`, `queryOne`, `run` e
 * `transaction` — e nao sabe (nem precisa saber) qual banco esta em uso.
 *
 * Todas as funcoes sao assincronas: o PostgreSQL e acessado pela rede e o
 * contrato precisa ser o mesmo nos dois bancos.
 */

type GlobalComBanco = typeof globalThis & {
  __vinculoBanco?: Banco;
  __vinculoCandidato?: CandidatoBanco;
};

/** Banco injetado manualmente (usado pelos testes). */
let bancoInjetado: Banco | null = null;

/** Abertura em andamento, para nao abrir duas conexoes ao mesmo tempo. */
let aberturaEmAndamento: Promise<Banco> | null = null;

/**
 * Cria o banco conforme o ambiente.
 *
 * A criacao do esquema no PostgreSQL pode falhar (credencial invalida,
 * rede instavel). A falha e propagada para quem chamou a consulta: assim o
 * health check responde "banco indisponivel" e a tela de login mostra o
 * erro, em vez de derrubar o sistema inteiro.
 */
async function criarBanco(): Promise<Banco> {
  if (DATABASE_URL) {
    const postgres = new BancoPostgres(criarExecutorNeon(DATABASE_URL));
    await postgres.inicializar();
    console.warn("[vinculo] Banco PostgreSQL (Neon) conectado.");
    return postgres;
  }

  const { db, candidato } = abrirBanco(resolverCandidatos({ dbPath: DB_PATH }));
  const globalRef = globalThis as GlobalComBanco;
  globalRef.__vinculoCandidato = candidato;

  if (candidato.origem === "temporario") {
    console.warn(
      `[vinculo] Banco em armazenamento efemero (${candidato.caminho}). ` +
        "Os dados nao sobrevivem a um novo deploy.",
    );
  } else {
    console.warn(`[vinculo] Banco aberto em ${candidato.caminho} (${candidato.origem}).`);
  }

  return new BancoSqlite(db, candidato);
}

/**
 * Devolve o banco em uso, abrindo-o no primeiro uso.
 *
 * A conexao fica em `globalThis` para sobreviver ao hot-reload do Next.js
 * em desenvolvimento e para reaproveitar a mesma conexao dentro de uma
 * instancia serverless.
 */
async function banco(): Promise<Banco> {
  if (bancoInjetado) return bancoInjetado;

  const globalRef = globalThis as GlobalComBanco;
  if (globalRef.__vinculoBanco) return globalRef.__vinculoBanco;

  if (!aberturaEmAndamento) {
    aberturaEmAndamento = criarBanco()
      .then((criado) => {
        (globalThis as GlobalComBanco).__vinculoBanco = criado;
        return criado;
      })
      .finally(() => {
        aberturaEmAndamento = null;
      });
  }

  return aberturaEmAndamento;
}

/**
 * Troca o banco em uso (somente para testes).
 *
 * Com `null`, o sistema volta a abrir o banco pelo ambiente.
 */
export function definirBanco(novo: Banco | null): void {
  bancoInjetado = novo;
  const globalRef = globalThis as GlobalComBanco;
  delete globalRef.__vinculoBanco;
}

/**
 * Banco em uso (o mesmo objeto que atende as consultas).
 *
 * Exposto para os scripts de manutencao, que precisam operar sobre o banco
 * diretamente — por exemplo, a migracao de dados do SQLite para o PostgreSQL.
 */
export async function bancoAtual(): Promise<Banco> {
  return banco();
}

/** Executa uma consulta que retorna multiplas linhas. */
export async function query<T = Record<string, unknown>>(
  sql: string,
  ...params: unknown[]
): Promise<T[]> {
  return (await banco()).query<T>(sql, ...params);
}

/** Executa uma consulta que retorna a primeira linha (ou undefined). */
export async function queryOne<T = Record<string, unknown>>(
  sql: string,
  ...params: unknown[]
): Promise<T | undefined> {
  return (await banco()).queryOne<T>(sql, ...params);
}

/** Executa INSERT/UPDATE/DELETE e retorna o `lastInsertRowid` quando aplicavel. */
export async function run(
  sql: string,
  ...params: unknown[]
): Promise<ResultadoExecucao> {
  return (await banco()).run(sql, ...params);
}

/**
 * Executa varias operacoes dentro de uma unica transacao.
 *
 * No SQLite, `BEGIN`/`COMMIT`. No PostgreSQL, os comandos sao enviados em
 * um unico lote transacional — todos entram ou nenhum entra.
 */
export async function transaction<T>(fn: () => Promise<T>): Promise<T> {
  return (await banco()).transaction(fn);
}

/** Executa um comando sem parametros (criacao de esquema, limpeza). */
export async function executar(sql: string): Promise<void> {
  return (await banco()).executar(sql);
}

/** Estado do banco, usado pela interface e pelo health check. */
export interface EstadoBanco {
  /** Driver em uso. */
  driver: DriverBanco;
  /** Verdadeiro quando os dados nao sobrevivem a um novo deploy. */
  efemero: boolean;
  /** De onde veio o caminho (SQLite) ou "postgres". */
  origem: OrigemBanco | "postgres";
}

/**
 * Situacao do banco sem depender de uma consulta.
 *
 * No PostgreSQL, os dados persistem (ha backup e acesso remoto): nao ha
 * necessidade de abrir a conexao para saber disso.
 */
export async function estadoBanco(): Promise<EstadoBanco> {
  if (DATABASE_URL && !bancoInjetado) {
    return { driver: "postgres", efemero: false, origem: "postgres" };
  }

  const atual = await banco();
  if (atual instanceof BancoSqlite) {
    return {
      driver: "sqlite",
      efemero: atual.candidato.efemero,
      origem: atual.candidato.origem,
    };
  }

  return { driver: atual.driver, efemero: false, origem: "postgres" };
}

/**
 * Indica que o banco esta em armazenamento efemero (sem persistencia entre
 * deploys). A interface usa isso para avisar a equipe antes que dados reais
 * sejam digitados e perdidos.
 */
export async function dbEhEfemero(): Promise<boolean> {
  return (await estadoBanco()).efemero;
}

/**
 * De onde veio o caminho do banco em uso ("configurado", "data",
 * "temporario" ou "postgres"). Usado no health check para diagnosticar
 * implantacoes.
 */
export async function origemBanco(): Promise<OrigemBanco | "postgres" | "indisponivel"> {
  try {
    return (await estadoBanco()).origem;
  } catch {
    return "indisponivel";
  }
}

/** Driver em uso ("sqlite", "postgres" ou "indisponivel"). */
export async function driverDoBanco(): Promise<DriverBanco | "indisponivel"> {
  try {
    return (await estadoBanco()).driver;
  } catch {
    return "indisponivel";
  }
}

/**
 * Caminho absoluto do arquivo do banco em uso.
 *
 * Vazio no PostgreSQL, onde nao existe arquivo: os dados vivem no servidor.
 */
export async function getDbPath(): Promise<string> {
  const globalRef = globalThis as GlobalComBanco;
  if (globalRef.__vinculoCandidato) return globalRef.__vinculoCandidato.caminho;
  if (DATABASE_URL) return "";
  try {
    const atual = await banco();
    return atual instanceof BancoSqlite ? atual.candidato.caminho : "";
  } catch {
    return "";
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
