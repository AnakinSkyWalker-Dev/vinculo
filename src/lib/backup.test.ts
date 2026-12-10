import { describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { BancoSqlite, abrirCandidato } from "./db/sqlite";
import { BancoPostgres } from "./db/postgres";
import { criarExecutorPGlite } from "./db/pglite";
import { definirBanco, run } from "./db/client";
import { criarBackup } from "@/lib/backup";

/**
 * Copia de seguranca.
 *
 * O caso que motivou a mudanca: em ambiente hospedado o diretorio do projeto
 * e somente leitura e a gravacao falhava com ENOENT. A copia precisa ser
 * gerada de qualquer jeito — e entregue para download.
 */

const CARIMBO = "2026-01-15T10:00:00.000Z";

async function semear(): Promise<void> {
  await run(
    `INSERT INTO usuarios (nome, email, senha_hash, papel, ativo, criado_em)
     VALUES (?, ?, ?, ?, ?, ?)`,
    "Ana Beatriz Ferreira",
    "direcao@apae.pr",
    "hash",
    "direcao",
    1,
    CARIMBO,
  );
  await run(
    `INSERT INTO responsaveis (nome, telefone, criado_em) VALUES (?, ?, ?)`,
    "Rosângela Maria Souza",
    "(43) 99810-1122",
    CARIMBO,
  );
}

describe("copia de seguranca", () => {
  it("gera um arquivo do SQLite e entrega o conteudo para download", async () => {
    const candidato = {
      caminho: ":memory:",
      origem: "data",
      efemero: false,
      descricao: "memoria",
    } as const;
    const sqlite = new BancoSqlite(abrirCandidato(candidato), candidato);
    definirBanco(sqlite);
    await semear();

    const resultado = await criarBackup();

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;

    expect(resultado.backup.arquivo).toMatch(/^vinculo-backup-.*\.db$/);
    expect(resultado.backup.tamanho).toBeGreaterThan(0);
    expect(resultado.backup.conteudo.length).toBeGreaterThan(0);

    // O conteudo e o arquivo real: decodificando, o SQLite responde.
    const bytes = Buffer.from(resultado.backup.conteudo, "base64");
    expect(bytes.subarray(0, 15).toString("utf8")).toContain("SQLite format 3");

    definirBanco(null);
    await sqlite.fechar();
  });

  it("gera um despejo em JSON no PostgreSQL", async () => {
    const pglite = new PGlite();
    const postgres = new BancoPostgres(criarExecutorPGlite(pglite));
    await postgres.inicializar();
    definirBanco(postgres);
    await semear();

    const resultado = await criarBackup();

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;

    expect(resultado.backup.arquivo).toMatch(/^vinculo-backup-.*\.json$/);
    expect(resultado.backup.tipo).toBe("application/json");

    const conteudo = JSON.parse(
      Buffer.from(resultado.backup.conteudo, "base64").toString("utf8"),
    ) as Record<string, unknown[]>;

    expect(conteudo.usuarios).toHaveLength(1);
    expect(conteudo.responsaveis).toHaveLength(1);
    // `sessoes` nao entra na copia: sao credenciais temporarias.
    expect(conteudo.sessoes).toBeUndefined();

    definirBanco(null);
    await pglite.close();
  });
});
