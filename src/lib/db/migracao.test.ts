import { describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { BancoSqlite, abrirCandidato } from "./sqlite";
import { BancoPostgres } from "./postgres";
import { criarExecutorPGlite } from "./pglite";
import { definirBanco, query, run } from "./client";
import { semearBaseDemonstracao } from "./dados-demo";
import { migrarDados } from "./migracao";

/**
 * Migracao de dados do SQLite para o PostgreSQL.
 *
 * A migracao usa um PostgreSQL de verdade (PGlite) no lugar do Neon: assim o
 * caminho exercitado em producao — copiar as tabelas, preservar as chaves e
 * reajustar as sequencias — e verificado sem depender da nuvem.
 */

interface Bancos {
  sqlite: BancoSqlite;
  postgres: BancoPostgres;
  pglite: PGlite;
}

async function criarBancos(): Promise<Bancos> {
  const candidato = {
    caminho: ":memory:",
    origem: "data",
    efemero: false,
    descricao: "memoria",
  } as const;
  const sqlite = new BancoSqlite(abrirCandidato(candidato), candidato);

  const pglite = new PGlite();
  const postgres = new BancoPostgres(criarExecutorPGlite(pglite));
  await postgres.inicializar();

  return { sqlite, postgres, pglite };
}

async function fecharBancos(bancos: Bancos): Promise<void> {
  definirBanco(null);
  await bancos.sqlite.fechar();
  await bancos.pglite.close();
}

/** Popula o banco de origem com os dados de demonstracao. */
async function semearOrigem(sqlite: BancoSqlite): Promise<void> {
  definirBanco(sqlite);
  await semearBaseDemonstracao({ run, query }, "hash-de-teste");
}

describe("migracao de dados do SQLite para o PostgreSQL", () => {
  it("copia todas as tabelas com as mesmas quantidades", async () => {
    const bancos = await criarBancos();
    await semearOrigem(bancos.sqlite);

    const resultado = await migrarDados(bancos.sqlite, bancos.postgres);

    expect(resultado.total).toBeGreaterThan(0);
    expect(resultado.ignoradas).toEqual([]);

    for (const tabela of Object.keys(resultado.tabelas)) {
      const origem = await bancos.sqlite.query<{ n: number }>(`SELECT COUNT(*) AS n FROM ${tabela}`);
      const destino = await bancos.postgres.query<{ n: number }>(
        `SELECT COUNT(*) AS n FROM ${tabela}`,
      );
      expect(Number(destino[0]?.n ?? 0)).toBe(Number(origem[0]?.n ?? 0));
    }

    await fecharBancos(bancos);
  });

  it("preserva as relacoes entre os registros", async () => {
    const bancos = await criarBancos();
    await semearOrigem(bancos.sqlite);
    await migrarDados(bancos.sqlite, bancos.postgres);

    // Todo atendimento aponta para um atendido existente.
    const orfaos = await bancos.postgres.query<{ n: number }>(
      `SELECT COUNT(*) AS n FROM atendimentos a
       WHERE NOT EXISTS (SELECT 1 FROM atendidos t WHERE t.id = a.atendido_id)`,
    );
    expect(Number(orfaos[0]?.n ?? 0)).toBe(0);

    // Os dados de um atendido chegam inteiros.
    const primeiroDestino = await bancos.postgres.query<{ nome: string }>(
      `SELECT nome FROM atendidos ORDER BY id LIMIT 1`,
    );
    const original = await bancos.sqlite.query<{ nome: string }>(
      `SELECT nome FROM atendidos ORDER BY id LIMIT 1`,
    );
    expect(primeiroDestino[0]?.nome).toBe(original[0]?.nome);

    await fecharBancos(bancos);
  });

  it("reajusta a sequencia de identidade do destino", async () => {
    const bancos = await criarBancos();
    await semearOrigem(bancos.sqlite);
    await migrarDados(bancos.sqlite, bancos.postgres);

    const maximo = await bancos.postgres.query<{ n: number }>(
      `SELECT COALESCE(MAX(id), 0) AS n FROM responsaveis`,
    );

    const novo = await bancos.postgres.run(
      `INSERT INTO responsaveis (nome, telefone, criado_em) VALUES (?, ?, ?)`,
      "Responsavel novo",
      "(43) 90000-0000",
      "2026-01-15T10:00:00.000Z",
    );

    expect(novo.lastInsertRowid).toBeGreaterThan(Number(maximo[0]?.n ?? 0));

    await fecharBancos(bancos);
  });

  it("nao copia a tabela de sessoes", async () => {
    const bancos = await criarBancos();
    await semearOrigem(bancos.sqlite);
    const resultado = await migrarDados(bancos.sqlite, bancos.postgres);

    expect(resultado.tabelas.sessoes).toBeUndefined();

    const sessoes = await bancos.postgres.query<{ n: number }>(
      `SELECT COUNT(*) AS n FROM sessoes`,
    );
    expect(Number(sessoes[0]?.n ?? 0)).toBe(0);

    await fecharBancos(bancos);
  });
});
