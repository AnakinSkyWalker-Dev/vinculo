import { describe, expect, it } from "vitest";
import { assinarSessao, ehTokenSessaoSemEstado, verificarSessao, type PayloadSessao } from "./sessao";

/**
 * A sessao sem estado e o que permite usar o sistema em serverless com varias
 * instancias: cada instancia tem seu proprio banco temporario, entao uma
 * sessao guardada no banco seria perdida na troca de instancia — a pessoa
 * voltaria para a tela de login mesmo com a senha correta.
 */

const SEGREDO = "segredo-de-teste-com-tamanho-suficiente-1234567890";

const PAYLOAD: PayloadSessao = {
  uid: 7,
  nome: "Ana Beatriz Ferreira",
  email: "direcao@apae.pr",
  papel: "direcao",
  exp: Math.floor(Date.now() / 1000) + 3600,
};

describe("sessao sem estado", () => {
  it("assina e valida um payload", () => {
    const token = assinarSessao(PAYLOAD, SEGREDO);

    expect(ehTokenSessaoSemEstado(token)).toBe(true);

    const payload = verificarSessao(token, SEGREDO);
    expect(payload).toEqual(PAYLOAD);
  });

  it("recusa um token adulterado", () => {
    const token = assinarSessao(PAYLOAD, SEGREDO);
    const partes = token.split(".");
    // Altera o papel dentro do payload, sem refazer a assinatura.
    partes[1] = Buffer.from(
      JSON.stringify({ ...PAYLOAD, papel: "familia" }),
      "utf8",
    ).toString("base64url");

    expect(verificarSessao(partes.join("."), SEGREDO)).toBeNull();
  });

  it("recusa um token assinado com outro segredo", () => {
    const token = assinarSessao(PAYLOAD, SEGREDO);

    expect(verificarSessao(token, "outro-segredo-com-tamanho-suficiente-12345")).toBeNull();
  });

  it("recusa um token expirado", () => {
    const expirado: PayloadSessao = { ...PAYLOAD, exp: Math.floor(Date.now() / 1000) - 10 };
    const token = assinarSessao(expirado, SEGREDO);

    expect(verificarSessao(token, SEGREDO)).toBeNull();
  });

  it("recusa formatos invalidos", () => {
    expect(verificarSessao("lixo", SEGREDO)).toBeNull();
    expect(verificarSessao("v1.sem.assinatura", SEGREDO)).toBeNull();
    expect(verificarSessao("v2.abc.def", SEGREDO)).toBeNull();
    expect(ehTokenSessaoSemEstado("token-opaco-do-banco")).toBe(false);
  });

  it("o mesmo payload gera o mesmo token (deterministico)", () => {
    expect(assinarSessao(PAYLOAD, SEGREDO)).toBe(assinarSessao(PAYLOAD, SEGREDO));
  });
});
