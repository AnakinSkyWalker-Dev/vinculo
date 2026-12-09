import { describe, expect, it } from "vitest";
import {
  schemaAtendido,
  schemaAtendimento,
  schemaComunicacao,
  schemaDespesa,
  schemaDoacao,
  schemaIndicador,
  erroDeValidacao,
  CHAVES_INDICADOR,
  ROTULO_INDICADOR,
} from "@/lib/validacao";

describe("schemaAtendido", () => {
  const base = {
    nome: "Lucas Oliveira Souza",
    data_nascimento: "2014-05-12",
    sexo: "masculino",
    condicao: "deficiencia_intelectual",
    cid: "F84.0",
    endereco: "Rua A, 100",
    bairro: "Centro",
    telefone: "(43) 99999-9999",
    email: "",
    responsavel_id: "1",
    situacao: "ativo",
    observacoes: "",
    consentimento_imagem: "true",
    consentimento_lgpd: "true",
  };

  it("aceita um cadastro completo valido", () => {
    const resultado = schemaAtendido.safeParse(base);
    expect(resultado.success).toBe(true);
  });

  it("exige nome com pelo menos dois caracteres", () => {
    const resultado = schemaAtendido.safeParse({ ...base, nome: "L" });
    expect(resultado.success).toBe(false);
  });

  it("recusa data de nascimento fora do formato ISO", () => {
    const resultado = schemaAtendido.safeParse({ ...base, data_nascimento: "12/05/2014" });
    expect(resultado.success).toBe(false);
  });

  it("recusa e-mail invalido", () => {
    const resultado = schemaAtendido.safeParse({ ...base, email: "invalido@" });
    expect(resultado.success).toBe(false);
  });

  it("recusa situacao fora da lista", () => {
    const resultado = schemaAtendido.safeParse({ ...base, situacao: "inexistente" });
    expect(resultado.success).toBe(false);
  });

  it("converte responsavel_id para numero", () => {
    const resultado = schemaAtendido.safeParse(base);
    expect(resultado.success).toBe(true);
    if (resultado.success) {
      expect(resultado.data.responsavel_id).toBe(1);
    }
  });
});

describe("schemaAtendimento", () => {
  it("exige um atendido valido", () => {
    const resultado = schemaAtendimento.safeParse({
      atendido_id: "0",
      tipo: "pedagogico",
      data: "2026-12-09",
    });
    expect(resultado.success).toBe(false);
  });

  it("rejeita hora fora do formato HH:MM", () => {
    const resultado = schemaAtendimento.safeParse({
      atendido_id: "1",
      tipo: "pedagogico",
      data: "2026-12-09",
      hora_inicio: "9h",
    });
    expect(resultado.success).toBe(false);
  });
});

describe("schemaDoacao", () => {
  it("aceita doacao financeira com valor", () => {
    const resultado = schemaDoacao.safeParse({
      tipo: "financeira",
      doador_nome: "Padaria Sao Jose",
      doador_tipo: "pessoa_juridica",
      documento: "",
      contato: "",
      valor: "1500.50",
      descricao: "",
      data: "2026-12-09",
      forma: "pix",
      status: "registrada",
    });
    expect(resultado.success).toBe(true);
    if (resultado.success) expect(resultado.data.valor).toBe(1500.5);
  });

  it("recusa valor negativo", () => {
    const resultado = schemaDoacao.safeParse({
      tipo: "financeira",
      doador_nome: "Padaria",
      doador_tipo: "pessoa_fisica",
      documento: "",
      contato: "",
      valor: "-10",
      descricao: "",
      data: "2026-12-09",
      forma: "",
      status: "registrada",
    });
    expect(resultado.success).toBe(false);
  });
});

describe("schemaDespesa", () => {
  it("recusa categoria desconhecida", () => {
    const resultado = schemaDespesa.safeParse({
      descricao: "Compra",
      categoria: "categoria_inexistente",
      valor: "10",
      data: "2026-12-09",
      forma_pagamento: "pix",
      fornecedor: "",
      documento: "",
      status: "registrada",
    });
    expect(resultado.success).toBe(false);
  });
});

describe("schemaComunicacao", () => {
  it("exige corpo com pelo menos cinco caracteres", () => {
    const resultado = schemaComunicacao.safeParse({
      titulo: "Aviso",
      corpo: "oi",
      canal: "whatsapp",
      tipo: "aviso",
      status: "rascunho",
      data_envio: "",
    });
    expect(resultado.success).toBe(false);
  });

  it("aceita uma comunicacao completa com destinatarios", () => {
    const resultado = schemaComunicacao.safeParse({
      titulo: "Lembrete de atendimento",
      corpo: "Passando para lembrar do atendimento.",
      canal: "whatsapp",
      tipo: "lembrete",
      status: "agendado",
      data_envio: "2026-12-09",
      responsavel_ids: [1, 2],
    });
    expect(resultado.success).toBe(true);
    if (resultado.success) expect(resultado.data.responsavel_ids).toHaveLength(2);
  });
});

describe("schemaIndicador", () => {
  it("aceita apenas as chaves conhecidas", () => {
    for (const chave of CHAVES_INDICADOR) {
      const resultado = schemaIndicador.safeParse({ chave, valor: "10" });
      expect(resultado.success).toBe(true);
    }
  });

  it("recusa chave desconhecida", () => {
    const resultado = schemaIndicador.safeParse({ chave: "chave_fake", valor: "10" });
    expect(resultado.success).toBe(false);
  });
});

describe("erroDeValidacao", () => {
  it("mapeia os erros por campo", () => {
    const resultado = schemaAtendido.safeParse({ nome: "L" });
    expect(resultado.success).toBe(false);
    if (!resultado.success) {
      const erro = erroDeValidacao(resultado.error);
      expect(erro.ok).toBe(false);
      if (!erro.ok) {
        expect(Object.keys(erro.campos ?? {})).toContain("nome");
      }
    }
  });
});

describe("rotulos dos indicadores", () => {
  it("todos os indicadores tem rotulo e unidade", () => {
    for (const chave of CHAVES_INDICADOR) {
      expect(ROTULO_INDICADOR[chave]).toBeTruthy();
    }
  });
});
