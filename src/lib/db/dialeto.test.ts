import { describe, expect, it } from "vitest";
import { traduzirComRetorno, traduzirSql } from "./dialeto";

/**
 * Traducao de dialeto SQLite -> PostgreSQL.
 *
 * O codigo de negocio escreve um unico SQL. Estes testes travam as regras
 * que fazem esse SQL funcionar nos dois bancos.
 */

describe("traduzirSql", () => {
  it("converte os marcadores de parametro", () => {
    expect(traduzirSql("SELECT * FROM users WHERE id = ? AND nome = ?")).toBe(
      "SELECT * FROM users WHERE id = $1 AND nome = $2",
    );
  });

  it("numera os marcadores na ordem em que aparecem", () => {
    expect(traduzirSql("UPDATE t SET a = ?, b = ?, c = ? WHERE id = ?")).toBe(
      "UPDATE t SET a = $1, b = $2, c = $3 WHERE id = $4",
    );
  });

  it("nao mexe em interrogacao dentro de texto", () => {
    expect(traduzirSql("SELECT * FROM t WHERE titulo = 'Cadastrado? Sim'")).toBe(
      "SELECT * FROM t WHERE titulo = 'Cadastrado? Sim'",
    );
  });

  it("nao mexe em interrogacao dentro de comentario", () => {
    expect(traduzirSql("SELECT 1 -- isso e um comentario?")).toBe(
      "SELECT 1 -- isso e um comentario?",
    );
  });

  it("troca LIKE por ILIKE (comparacao sem distincao de caixa)", () => {
    expect(traduzirSql("SELECT * FROM t WHERE nome LIKE ?")).toBe(
      "SELECT * FROM t WHERE nome ILIKE $1",
    );
    expect(traduzirSql("SELECT * FROM t WHERE lower(nome) LIKE lower(?)")).toBe(
      "SELECT * FROM t WHERE lower(nome) ILIKE lower($1)",
    );
  });

  it("traduz julianday para epoch", () => {
    const traduzido = traduzirSql(
      "SELECT AVG((julianday(respondido_em) - julianday(enviado_em)) * 24) AS media",
    );
    expect(traduzido).toContain("EXTRACT(EPOCH FROM (respondido_em::timestamptz))");
    expect(traduzido).toContain("EXTRACT(EPOCH FROM (enviado_em::timestamptz))");
    expect(traduzido).not.toContain("julianday");
  });

  it("traduz datetime('now') para now()", () => {
    expect(traduzirSql("SELECT datetime('now')")).toBe("SELECT now()");
  });

  it("traduz INSERT OR IGNORE para ON CONFLICT DO NOTHING", () => {
    expect(
      traduzirSql("INSERT OR IGNORE INTO usuarios (nome, email) VALUES (?, ?)"),
    ).toBe("INSERT INTO usuarios (nome, email) VALUES ($1, $2) ON CONFLICT DO NOTHING");
  });

  it("explicita a ordem dos nulos no ORDER BY", () => {
    // No SQLite os nulos vem primeiro em ordem crescente.
    expect(traduzirSql("SELECT * FROM e ORDER BY e.data, e.hora_inicio")).toBe(
      "SELECT * FROM e ORDER BY e.data NULLS FIRST, e.hora_inicio NULLS FIRST",
    );
    // Em ordem decrescente, os nulos ficam por ultimo.
    expect(traduzirSql("SELECT * FROM e ORDER BY e.data DESC")).toBe(
      "SELECT * FROM e ORDER BY e.data DESC NULLS LAST",
    );
  });

  it("para o ORDER BY no limite, sem incluir-lo na ordenacao", () => {
    expect(traduzirSql("SELECT * FROM e ORDER BY e.data LIMIT ?")).toBe(
      "SELECT * FROM e ORDER BY e.data NULLS FIRST LIMIT $1",
    );
  });

  it("preserva o texto do comando", () => {
    const sql = "SELECT * FROM comunicacoes WHERE corpo LIKE '%aviso%' AND titulo = ?";
    expect(traduzirSql(sql)).toBe(
      "SELECT * FROM comunicacoes WHERE corpo ILIKE '%aviso%' AND titulo = $1",
    );
  });
});

describe("traduzirComRetorno", () => {
  it("acrescenta RETURNING id nos INSERT", () => {
    expect(traduzirComRetorno("INSERT INTO usuarios (nome) VALUES (?)")).toBe(
      "INSERT INTO usuarios (nome) VALUES ($1) RETURNING id",
    );
  });

  it("nao altera UPDATE nem DELETE", () => {
    expect(traduzirComRetorno("UPDATE usuarios SET nome = ? WHERE id = ?")).toBe(
      "UPDATE usuarios SET nome = $1 WHERE id = $2",
    );
    expect(traduzirComRetorno("DELETE FROM usuarios WHERE id = ?")).toBe(
      "DELETE FROM usuarios WHERE id = $1",
    );
  });

  it("nao duplica um RETURNING ja existente", () => {
    expect(traduzirComRetorno("INSERT INTO usuarios (nome) VALUES (?) RETURNING id")).toBe(
      "INSERT INTO usuarios (nome) VALUES ($1) RETURNING id",
    );
  });
});
