import { describe, expect, it } from "vitest";
import {
  papelPermite,
  permissoesDoPapel,
  ehPapel,
  PAPEIS,
  PERMISSOES,
  type Papel,
} from "@/lib/rbac";

describe("matriz de permissoes (RBAC)", () => {
  it("a direcao tem todas as permissoes", () => {
    const permissoesDirecao = permissoesDoPapel("direcao");
    expect(permissoesDirecao.length).toBe(PERMISSOES.length);
    for (const permissao of PERMISSOES) {
      expect(permissoesDirecao).toContain(permissao);
    }
  });

  it("cada papel nao pode ter mais permissoes que a direcao", () => {
    for (const papel of PAPEIS) {
      expect(permissoesDoPapel(papel).length).toBeLessThanOrEqual(
        permissoesDoPapel("direcao").length,
      );
    }
  });

  it("familia nao acessa dados financeiros nem de indicadores", () => {
    expect(papelPermite("familia", "doacoes:ver")).toBe(false);
    expect(papelPermite("familia", "despesas:ver")).toBe(false);
    expect(papelPermite("familia", "indicadores:ver")).toBe(false);
    expect(papelPermite("familia", "usuarios:editar")).toBe(false);
  });

  it("familia e doador nao acessam as listas administrativas de terceiros", () => {
    for (const papel of ["familia", "doador"] as Papel[]) {
      expect(papelPermite(papel, "atendidos:ver")).toBe(false);
      expect(papelPermite(papel, "atendimentos:ver")).toBe(false);
      expect(papelPermite(papel, "documentos:ver")).toBe(false);
      expect(papelPermite(papel, "doacoes:ver")).toBe(false);
      expect(papelPermite(papel, "despesas:ver")).toBe(false);
      expect(papelPermite(papel, "estoque:ver")).toBe(false);
    }
  });

  it("familia e doador nao podem alterar registros", () => {
    for (const papel of ["familia", "doador"] as Papel[]) {
      expect(papelPermite(papel, "atendidos:editar")).toBe(false);
      expect(papelPermite(papel, "doacoes:editar")).toBe(false);
      expect(papelPermite(papel, "atendimentos:editar")).toBe(false);
      expect(papelPermite(papel, "comunicacao:editar")).toBe(false);
    }
  });

  it("doador e familia veem apenas agenda e comunicados", () => {
    for (const papel of ["familia", "doador"] as Papel[]) {
      expect(papelPermite(papel, "comunicacao:ver")).toBe(true);
    }
    expect(papelPermite("familia", "agenda:ver")).toBe(true);
    expect(papelPermite("doador", "agenda:ver")).toBe(false);
  });

  it("secretaria administra os tres modulos priorizados", () => {
    expect(papelPermite("secretaria", "atendidos:editar")).toBe(true);
    expect(papelPermite("secretaria", "doacoes:editar")).toBe(true);
    expect(papelPermite("secretaria", "despesas:editar")).toBe(true);
    expect(papelPermite("secretaria", "comunicacao:enviar")).toBe(true);
  });

  it("professor registra atendimentos mas nao mexe no financeiro", () => {
    expect(papelPermite("pedagogico", "atendimentos:editar")).toBe(true);
    expect(papelPermite("pedagogico", "doacoes:editar")).toBe(false);
    expect(papelPermite("pedagogico", "despesas:editar")).toBe(false);
  });

  it("somente a direcao gerencia o sistema", () => {
    for (const papel of PAPEIS) {
      expect(papelPermite(papel, "configuracoes:gerenciar")).toBe(papel === "direcao");
    }
  });

  it("a direcao e super-admin: permite qualquer permissao, inclusive futuras", () => {
    // Todas as permissoes do catalogo seguem liberadas.
    for (const permissao of PERMISSOES) {
      expect(papelPermite("direcao", permissao)).toBe(true);
    }
    // Permissao que ainda nao existe no catalogo: a direcao pode executar.
    expect(papelPermite("direcao", "modulo:novo")).toBe(true);
    expect(papelPermite("direcao", "")).toBe(true);
  });

  it("os demais papeis nao recebem permissoes fora da matriz", () => {
    for (const papel of PAPEIS) {
      if (papel === "direcao") continue;
      expect(papelPermite(papel, "modulo:novo")).toBe(false);
    }
    // A matriz continua valendo para os demais papeis.
    expect(papelPermite("secretaria", "usuarios:ver")).toBe(true);
    expect(papelPermite("secretaria", "usuarios:editar")).toBe(false);
    expect(papelPermite("pedagogico", "usuarios:editar")).toBe(false);
  });

  it("ehPapel funciona com valores nulos", () => {
    expect(ehPapel(null, "direcao")).toBe(false);
    expect(ehPapel(undefined, "direcao")).toBe(false);
    expect(ehPapel("direcao", "direcao")).toBe(true);
    expect(ehPapel("secretaria", "direcao")).toBe(false);
    expect(ehPapel("secretaria", "direcao", "secretaria")).toBe(true);
  });
});
