import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ehCaminhoEphemero, resolverCandidatos, type CandidatoBanco } from "./caminho";
import { abrirBanco, abrirCandidato } from "./sqlite";

/**
 * Regressao do deploy na Vercel: com `VINCULO_DB_PATH` apontando para um
 * diretorio somente leitura, o sistema caia com
 * `ENOENT: ... mkdir '/var/task/data'` e derrubava todas as paginas.
 *
 * A regra que estes testes travam: um caminho invalido nunca derruba o
 * sistema — o banco abre no proximo candidato e, se nenhum funcionar, o erro
 * explica todas as tentativas.
 */

const temporarios: string[] = [];

function pastaTemporaria(): string {
  const pasta = mkdtempSync(path.join(os.tmpdir(), "vinculo-teste-"));
  temporarios.push(pasta);
  return pasta;
}

/** Caminho que jamais pode ser criado: um arquivo comum no lugar do diretorio. */
function caminhoImpossivel(): string {
  const pasta = pastaTemporaria();
  const arquivo = path.join(pasta, "arquivo.txt");
  writeFileSync(arquivo, "nao e um diretorio");
  return path.join(arquivo, "vinculo.db");
}

afterEach(() => {
  while (temporarios.length > 0) {
    const pasta = temporarios.pop();
    if (pasta) rmSync(pasta, { recursive: true, force: true });
  }
});

describe("resolverCandidatos", () => {
  it("usa o caminho configurado, depois data/ e por fim o temporario", () => {
    const candidatos = resolverCandidatos({
      dbPath: "/dados/vinculo.db",
      cwd: "/app",
      tmpdir: "/tmp",
    });

    expect(candidatos).toHaveLength(3);
    expect(candidatos[0].origem).toBe("configurado");
    expect(candidatos[0].caminho).toBe("/dados/vinculo.db");
    expect(candidatos[1].origem).toBe("data");
    expect(candidatos[1].caminho).toBe(path.join("/app", "data", "vinculo.db"));
    expect(candidatos[2].origem).toBe("temporario");
    expect(candidatos[2].caminho).toBe(path.join("/tmp", "vinculo", "vinculo.db"));
  });

  it("resolve caminho relativo a partir da raiz do projeto", () => {
    const candidatos = resolverCandidatos({
      dbPath: "data/vinculo.db",
      cwd: "/var/task",
      tmpdir: "/tmp",
    });

    expect(candidatos[0].caminho).toBe(path.join("/var/task", "data", "vinculo.db"));
  });

  it("pula o candidato configurado quando a variavel nao existe", () => {
    const candidatos = resolverCandidatos({ dbPath: undefined, cwd: "/app", tmpdir: "/tmp" });

    expect(candidatos).toHaveLength(2);
    expect(candidatos.map((c) => c.origem)).toEqual(["data", "temporario"]);
  });

  it("ignora valores em branco", () => {
    const candidatos = resolverCandidatos({ dbPath: "   ", cwd: "/app", tmpdir: "/tmp" });

    expect(candidatos[0].origem).toBe("data");
  });

  it("marca como efemero o banco dentro do diretorio temporario", () => {
    expect(ehCaminhoEphemero("/tmp/vinculo/vinculo.db", "/tmp")).toBe(true);
    expect(ehCaminhoEphemero("/app/data/vinculo.db", "/tmp")).toBe(false);

    const semConfiguracao = resolverCandidatos({ cwd: "/app", tmpdir: "/tmp" });
    expect(semConfiguracao[0].origem).toBe("data");
    expect(semConfiguracao[0].efemero).toBe(false);
    expect(semConfiguracao[1].origem).toBe("temporario");
    expect(semConfiguracao[1].efemero).toBe(true);
  });
});

describe("abrirBanco", () => {
  it("cai no proximo candidato quando o caminho configurado e invalido", () => {
    const pasta = pastaTemporaria();
    const valido = path.join(pasta, "vinculo.db");

    const candidatos: CandidatoBanco[] = [
      {
        caminho: caminhoImpossivel(),
        origem: "configurado",
        efemero: false,
        descricao: "VINCULO_DB_PATH (invalido)",
      },
      { caminho: valido, origem: "temporario", efemero: true, descricao: "temporario (valido)" },
    ];

    const { db, candidato } = abrirBanco(candidatos);

    expect(candidato.origem).toBe("temporario");
    expect(candidato.caminho).toBe(valido);
    expect(db.prepare("SELECT COUNT(*) AS total FROM usuarios").get()).toEqual({ total: 0 });

    db.close();
  });

  it("explica todas as tentativas quando nenhum caminho funciona", () => {
    const candidatos: CandidatoBanco[] = [
      { caminho: caminhoImpossivel(), origem: "configurado", efemero: false, descricao: "A" },
      { caminho: caminhoImpossivel(), origem: "data", efemero: false, descricao: "B" },
    ];

    expect(() => abrirBanco(candidatos)).toThrowError(/Nao foi possivel abrir o banco/);
    expect(() => abrirBanco(candidatos)).toThrowError(/A ->/);
    expect(() => abrirBanco(candidatos)).toThrowError(/B ->/);
  });

  it("cria o esquema no banco recem-aberto", () => {
    const pasta = pastaTemporaria();
    const db = abrirCandidato({
      caminho: path.join(pasta, "vinculo.db"),
      origem: "data",
      efemero: false,
      descricao: "teste",
    });

    const tabelas = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all()
      .map((linha) => (linha as { name: string }).name);

    expect(tabelas).toContain("usuarios");
    expect(tabelas).toContain("atendidos");

    db.close();
  });
});
