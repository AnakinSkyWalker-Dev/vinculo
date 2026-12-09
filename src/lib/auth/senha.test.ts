import { describe, expect, it } from "vitest";
import { gerarHashSenha, gerarToken, hashToken, verificarSenha } from "@/lib/auth/senha";

describe("hash de senha (scrypt)", () => {
  it("gera hashes diferentes para a mesma senha (salt aleatorio)", () => {
    const primeiro = gerarHashSenha("vinculo@2026");
    const segundo = gerarHashSenha("vinculo@2026");

    expect(primeiro).not.toBe(segundo);
    expect(primeiro.startsWith("scrypt$")).toBe(true);
    expect(primeiro.split("$")).toHaveLength(3);
  });

  it("confere a senha correta", () => {
    const hash = gerarHashSenha("senha-forte-123");
    expect(verificarSenha("senha-forte-123", hash)).toBe(true);
  });

  it("recusa a senha errada", () => {
    const hash = gerarHashSenha("senha-forte-123");
    expect(verificarSenha("senha-forte-124", hash)).toBe(false);
    expect(verificarSenha("", hash)).toBe(false);
  });

  it("recusa hashes malformados sem lancar excecao", () => {
    expect(verificarSenha("qualquer", "")).toBe(false);
    expect(verificarSenha("qualquer", "sem-cifrao")).toBe(false);
    expect(verificarSenha("qualquer", "bcrypt$a$b")).toBe(false);
  });
});

describe("token de sessao", () => {
  it("gera tokens aleatorios de 32 bytes", () => {
    const token = gerarToken();
    expect(token).toHaveLength(64);
    expect(/^[0-9a-f]+$/.test(token)).toBe(true);
    expect(gerarToken()).not.toBe(token);
  });

  it("guarda apenas o hash do token", () => {
    const token = gerarToken();
    const hash = hashToken(token);

    expect(hash).toHaveLength(64);
    expect(hash).not.toBe(token);
    expect(hashToken(token)).toBe(hash);
  });
});
