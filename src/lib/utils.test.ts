import { describe, expect, it } from "vitest";
import {
  aplicarVariaveis,
  calcularIdade,
  formatarData,
  formatarMoeda,
  formatarNumero,
  gerarCodigo,
  iniciais,
  linkWhatsApp,
  nomeDoMes,
  normalizar,
  pad2,
} from "@/lib/utils";

describe("formatadores", () => {
  it("formata valores em Real brasileiro", () => {
    // O Intl usa espaco inseparavel (U+00A0) entre "R$" e o numero.
    const esperado = `R$${String.fromCharCode(160)}1.234,50`;
    expect(formatarMoeda(1234.5)).toBe(esperado);
    expect(formatarMoeda(0)).toBe(`R$${String.fromCharCode(160)}0,00`);
    expect(formatarMoeda(1234.5).replace(/\u00a0/g, " ")).toBe("R$ 1.234,50");
  });

  it("formata numeros com separador de milhar", () => {
    expect(formatarNumero(1234.5, 1)).toBe("1.234,5");
    expect(formatarNumero(42)).toBe("42");
  });

  it("formata datas ISO no padrao brasileiro", () => {
    expect(formatarData("2026-12-09")).toBe("09/12/2026");
    expect(formatarData(null)).toBe("—");
    expect(formatarData("")).toBe("—");
  });
});

describe("iniciais", () => {
  it("usa primeiro e ultimo nome", () => {
    expect(iniciais("Ana Beatriz Ferreira")).toBe("AF");
  });

  it("usa as duas primeiras letras de um nome unico", () => {
    expect(iniciais("Ana")).toBe("AN");
  });

  it("lida com espacos extras", () => {
    expect(iniciais("  Joao   Pedro  ")).toBe("JP");
  });

  it("ignora palavras que nao comecam por letra", () => {
    // Nome criado pelo bootstrap: as iniciais precisam ser "DI", nao "D(".
    expect(iniciais("Direção (inicial)")).toBe("DI");
    expect(iniciais("Direção")).toBe("DI");
  });

  it("devolve interrogacao para entrada vazia", () => {
    expect(iniciais("   ")).toBe("?");
  });
});

describe("normalizar", () => {
  it("remove acentos e caixa", () => {
    expect(normalizar("José Ávila")).toBe("jose avila");
  });
});

describe("datas", () => {
  it("nomeia os meses", () => {
    expect(nomeDoMes(1)).toBe("janeiro");
    expect(nomeDoMes(3)).toBe("março");
    expect(nomeDoMes(12)).toBe("dezembro");
  });

  it("devolve vazio para mes invalido", () => {
    expect(nomeDoMes(0)).toBe("");
    expect(nomeDoMes(13)).toBe("");
  });

  it("completa numeros com zero a esquerda", () => {
    expect(pad2(1)).toBe("01");
    expect(pad2(12)).toBe("12");
    expect(pad2(31)).toBe("31");
  });
});

describe("gerarCodigo", () => {
  it("formata com zero a esquerda", () => {
    expect(gerarCodigo("ATD", 1)).toBe("ATD-0001");
    expect(gerarCodigo("ATD", 42)).toBe("ATD-0042");
    expect(gerarCodigo("ATD", 1234)).toBe("ATD-1234");
  });
});

describe("linkWhatsApp", () => {
  it("adiciona o codigo do pais e codifica a mensagem", () => {
    const link = linkWhatsApp("(43) 99920-4002", "Olá, APAE!");
    expect(link).toContain("wa.me/5543999204002");
    expect(link).toContain("text=");
    expect(decodeURIComponent(link.split("text=")[1])).toBe("Olá, APAE!");
  });

  it("nao duplica o prefixo 55 quando ja presente", () => {
    const link = linkWhatsApp("5543999204002", "Oi");
    expect(link).toContain("wa.me/5543999204002");
  });
});

describe("aplicarVariaveis", () => {
  it("substitui os marcadores conhecidos", () => {
    const modelo = "Ola, {{nome}}! O atendimento de {{atendido}} sera em {{data}}.";
    const resultado = aplicarVariaveis(modelo, {
      nome: "Ana",
      atendido: "Lucas",
      data: "09/12/2026",
    });
    expect(resultado).toBe("Ola, Ana! O atendimento de Lucas sera em 09/12/2026.");
  });

  it("preserva marcadores desconhecidos", () => {
    expect(aplicarVariaveis("{{nome}} e {{inexistente}}", { nome: "Ana" })).toBe(
      "Ana e {{inexistente}}",
    );
  });

  it("aceita marcadores com espacos internos", () => {
    expect(aplicarVariaveis("{{ nome }}", { nome: "Ana" })).toBe("Ana");
  });
});

describe("calcularIdade", () => {
  it("calcula a idade a partir da data de nascimento", () => {
    const ano = new Date().getFullYear();
    expect(calcularIdade(`${ano - 10}-01-01`)).toBe(10);
  });

  it("devolve null para datas invalidas ou ausentes", () => {
    expect(calcularIdade(null)).toBeNull();
    expect(calcularIdade("")).toBeNull();
    expect(calcularIdade("data-invalida")).toBeNull();
  });

  it("rejeita idades improvaveis", () => {
    expect(calcularIdade("1800-01-01")).toBeNull();
  });
});
