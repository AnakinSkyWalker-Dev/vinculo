import { describe, expect, it } from "vitest";
import {
  estaBloqueado,
  limparFalhas,
  minutosDeBloqueio,
  registrarFalha,
} from "@/lib/rate-limit";

describe("limitador de tentativas", () => {
  it("começa liberado", () => {
    expect(estaBloqueado("ip:email-novo")).toBe(false);
    expect(minutosDeBloqueio("ip:email-novo")).toBe(0);
  });

  it("bloqueia apos o limite de falhas", () => {
    const chave = "10.0.0.1:teste@apae.pr";

    for (let tentativa = 1; tentativa <= 8; tentativa += 1) {
      registrarFalha(chave);
    }

    expect(estaBloqueado(chave)).toBe(true);
    expect(minutosDeBloqueio(chave)).toBeGreaterThan(0);
  });

  it("nao bloqueia antes do limite", () => {
    const chave = "10.0.0.2:teste@apae.pr";

    for (let tentativa = 1; tentativa <= 3; tentativa += 1) {
      registrarFalha(chave);
    }

    expect(estaBloqueado(chave)).toBe(false);
  });

  it("libera o acesso apos um login bem-sucedido", () => {
    const chave = "10.0.0.3:teste@apae.pr";

    for (let tentativa = 1; tentativa <= 8; tentativa += 1) {
      registrarFalha(chave);
    }
    expect(estaBloqueado(chave)).toBe(true);

    limparFalhas(chave);
    expect(estaBloqueado(chave)).toBe(false);
  });

  it("separa as tentativas por chave", () => {
    registrarFalha("10.0.0.4:primeiro@apae.pr");
    expect(estaBloqueado("10.0.0.4:primeiro@apae.pr")).toBe(false);
    expect(estaBloqueado("10.0.0.5:segundo@apae.pr")).toBe(false);
  });
});
