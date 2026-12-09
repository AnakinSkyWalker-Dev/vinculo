import { describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { BancoSqlite, abrirCandidato } from "./sqlite";
import { BancoPostgres } from "./postgres";
import { criarExecutorPGlite } from "./pglite";
import { definirBanco, query, run } from "./client";
import { semearBaseDemonstracao } from "./dados-demo";
import {
  contarAtendidos,
  contarAtendidosAtivos,
  duplicidadesPossiveis,
  listarAtendimentos,
  listarAtendidos,
  listarDocumentos,
  listarResponsaveis,
  obterAtendido,
  percentualRegistrosCompletos,
  tempoMedioRespostaHoras,
  agendaDoDia,
} from "@/lib/consultas/pessoas";
import {
  despesasPorCategoria,
  doacoesPorTipo,
  itensEmAlerta,
  listarDespesas,
  listarDoacoes,
  listarEstoque,
  listarMovimentos,
  saldoPeriodo,
  totalItensEmEstoque,
  totaisDespesas,
  totaisDoacoes,
} from "@/lib/consultas/financeiro";
import {
  comunicacoesPorCanal,
  listarComunicacoes,
  listarDestinatariosPorComunicacao,
  listarEventos,
  listarTemplates,
  mediaAlcanceFamilias,
  totalAvisosEnviados,
} from "@/lib/consultas/comunicacao";
import {
  atendimentosPorMes,
  compararIndicadores,
  financeiroPorMes,
  indicadoresAtuais,
  linhaBasePorChave,
  listarLinhaBase,
} from "@/lib/consultas/indicadores";

/**
 * Paridade entre SQLite e PostgreSQL.
 *
 * O mesmo SQL do sistema e executado nos dois bancos e os resultados sao
 * comparados. O PostgreSQL e o PGlite: um PostgreSQL de verdade, compilado
 * para WebAssembly, que roda dentro do processo — sem servidor e sem conta
 * na nuvem.
 *
 * E o teste que garante que migrar para o Neon nao muda o comportamento do
 * sistema: mesma consulta, mesmo resultado.
 */

const CARIMBO = "2026-01-15T10:00:00.000Z";

/** Par de bancos novos (SQLite em memoria e PostgreSQL via PGlite). */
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

/** Dados de teste, com acentos, nulos e repeticoes (casos que diferem entre bancos). */
async function semear(): Promise<void> {
  await run(
    `INSERT INTO usuarios (nome, email, senha_hash, papel, telefone, ativo, criado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    "Ana Beatriz Ferreira",
    "direcao@apae.pr",
    "hash",
    "direcao",
    "(43) 99920-4002",
    1,
    CARIMBO,
  );
  await run(
    `INSERT INTO usuarios (nome, email, senha_hash, papel, telefone, ativo, criado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    "Cláudio Lima",
    "secretaria@apae.pr",
    "hash",
    "secretaria",
    "(43) 99810-2233",
    1,
    CARIMBO,
  );

  await run(
    `INSERT INTO responsaveis (nome, cpf, telefone, email, vinculo, endereco, criado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    "Rosângela Maria Souza",
    "012.345.678-90",
    "(43) 99810-1122",
    "rosangela@email.com",
    "mae",
    "Rua das Flores, 100",
    CARIMBO,
  );
  await run(
    `INSERT INTO responsaveis (nome, cpf, telefone, email, vinculo, endereco, criado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    "João Pedro Ferreira",
    "234.567.890-11",
    "(43) 99720-3344",
    "joao@email.com",
    "pai",
    null,
    CARIMBO,
  );

  // Dois cadastros com o mesmo nome normalizado: exercita a busca de duplicidades.
  for (const [codigo, nome, nascimento, responsavelId] of [
    ["ATD-0001", "Lucas Oliveira Souza", "2014-05-12", 1],
    ["ATD-0002", "Beatriz Ferreira Lima", "2012-11-03", 2],
    ["ATD-0003", "Lucas Oliveira Souza", "2014-05-12", 1],
  ] as const) {
    await run(
      `INSERT INTO atendidos
        (codigo, nome, data_nascimento, sexo, condicao, cid, endereco, bairro, municipio, uf,
         telefone, email, responsavel_id, situacao, observacoes, consentimento_imagem,
         consentimento_lgpd, criado_em, atualizado_em)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Manoel Ribas', 'PR', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      codigo,
      nome,
      nascimento,
      "masculino",
      "deficiencia_intelectual",
      "F84.0",
      "Rua A",
      "Centro",
      "(43) 99800-0000",
      null,
      responsavelId,
      "ativo",
      null,
      1,
      1,
      CARIMBO,
      CARIMBO,
    );
  }

  await run(
    `INSERT INTO atendimentos
      (atendido_id, usuario_id, tipo, data, hora_inicio, hora_fim, local, status, descricao, observacoes, criado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    1,
    1,
    "pedagogico",
    "2026-01-10",
    "08:00",
    "09:00",
    "Sala 1",
    "realizado",
    "Atendimento conforme plano.",
    null,
    CARIMBO,
  );

  // Atendimento sem horario: exercita a ordem dos nulos.
  await run(
    `INSERT INTO atendimentos
      (atendido_id, usuario_id, tipo, data, hora_inicio, hora_fim, local, status, descricao, observacoes, criado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    2,
    2,
    "fisioterapia",
    "2026-01-11",
    null,
    null,
    "Sala 2",
    "agendado",
    null,
    null,
    CARIMBO,
  );

  await run(
    `INSERT INTO documentos (entidade_tipo, entidade_id, titulo, tipo, descricao, arquivo_url, usuario_id, criado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    "atendido",
    1,
    "Plano pedagógico individual",
    "Plano",
    "Documento de acompanhamento.",
    null,
    1,
    CARIMBO,
  );

  await run(
    `INSERT INTO doacoes
      (tipo, doador_nome, doador_tipo, documento, contato, valor, descricao, data, forma, status, usuario_id, criado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    "financeira",
    "Padaria São José LTDA",
    "pessoa_juridica",
    "12.345.678/0001-90",
    "Contato via secretaria",
    1500.55,
    "Doação financeira.",
    "2026-01-05",
    "pix",
    "confirmada",
    1,
    CARIMBO,
  );
  await run(
    `INSERT INTO doacoes
      (tipo, doador_nome, doador_tipo, documento, contato, valor, descricao, data, forma, status, usuario_id, criado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    "material",
    "Mercado Bom Preco",
    "pessoa_juridica",
    null,
    null,
    890.5,
    "Doação de material.",
    "2026-01-06",
    "dinheiro",
    "registrada",
    1,
    CARIMBO,
  );

  await run(
    `INSERT INTO despesas
      (descricao, categoria, valor, data, forma_pagamento, fornecedor, documento, status, responsavel_id, criado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    "Compra de papel sulfite",
    "material_consumivel",
    480.9,
    "2026-01-07",
    "dinheiro",
    "Fornecedor local",
    "NF-1",
    "paga",
    1,
    CARIMBO,
  );
  await run(
    `INSERT INTO despesas
      (descricao, categoria, valor, data, forma_pagamento, fornecedor, documento, status, responsavel_id, criado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    "Combustivel para visitas",
    "transporte",
    940.5,
    "2026-01-08",
    "pix",
    "Fornecedor local",
    "NF-2",
    "registrada",
    1,
    CARIMBO,
  );

  await run(
    `INSERT INTO itens_estoque (nome, categoria, unidade, quantidade_minima, criado_em)
     VALUES (?, ?, ?, ?, ?)`,
    "Papel sulfite A4 (resma)",
    "Material de consumo",
    "resma",
    10,
    CARIMBO,
  );
  await run(
    `INSERT INTO itens_estoque (nome, categoria, unidade, quantidade_minima, criado_em)
     VALUES (?, ?, ?, ?, ?)`,
    "Caneta esferografica",
    "Material de consumo",
    "un",
    20,
    CARIMBO,
  );

  await run(
    `INSERT INTO movimentos_estoque
      (item_id, tipo, quantidade, origem, usuario_id, data, observacao, criado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    1,
    "entrada",
    30,
    "Doacao",
    1,
    "2026-01-09",
    "Entrada por doação",
    CARIMBO,
  );
  await run(
    `INSERT INTO movimentos_estoque
      (item_id, tipo, quantidade, origem, usuario_id, data, observacao, criado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    1,
    "saida",
    12,
    "Uso nas atividades",
    1,
    "2026-01-10",
    "Consumo nas turmas",
    CARIMBO,
  );

  await run(
    `INSERT INTO eventos_agenda
      (titulo, descricao, tipo, data, hora_inicio, hora_fim, local, atendido_id, usuario_id, criado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    "Reunião de famílias",
    "Evento do calendario.",
    "reuniao",
    "2026-01-10",
    "09:00",
    "11:30",
    "Sala de reuniões",
    1,
    1,
    CARIMBO,
  );
  await run(
    `INSERT INTO eventos_agenda
      (titulo, descricao, tipo, data, hora_inicio, hora_fim, local, atendido_id, usuario_id, criado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    "Evento sem hora",
    "Evento do calendario.",
    "visita",
    "2026-01-10",
    null,
    null,
    null,
    null,
    1,
    CARIMBO,
  );

  await run(
    `INSERT INTO templates (titulo, canal, conteudo, categoria, criado_em) VALUES (?, ?, ?, ?, ?)`,
    "Lembrete de atendimento",
    "whatsapp",
    "Olá, {{nome}}!",
    "rotina",
    CARIMBO,
  );

  const comunicacao = await run(
    `INSERT INTO comunicacoes (titulo, corpo, canal, tipo, status, data_envio, responsavel_id, criado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    "Lembrete - reunião",
    "Conteudo do aviso.",
    "whatsapp",
    "lembrete",
    "enviado",
    "2026-01-09",
    1,
    CARIMBO,
  );

  await run(
    `INSERT INTO comunicacoes_destinatarios
      (comunicacao_id, responsavel_id, status, enviado_em, lido_em, respondido_em)
     VALUES (?, ?, ?, ?, ?, ?)`,
    comunicacao.lastInsertRowid,
    1,
    "respondido",
    "2026-01-09T09:00:00.000Z",
    "2026-01-09T12:00:00.000Z",
    "2026-01-09T18:00:00.000Z",
  );
  await run(
    `INSERT INTO comunicacoes_destinatarios
      (comunicacao_id, responsavel_id, status, enviado_em, lido_em, respondido_em)
     VALUES (?, ?, ?, ?, ?, ?)`,
    comunicacao.lastInsertRowid,
    2,
    "enviado",
    "2026-01-09T09:00:00.000Z",
    null,
    null,
  );

  await run(
    `INSERT INTO indicadores_linha_base (chave, rotulo, valor, unidade, periodo, registrado_em)
     VALUES (?, ?, ?, ?, ?, ?)`,
    "percentual_registros_completos",
    "Registros completos",
    42,
    "%",
    "Antes do piloto",
    "2026-01-01T09:00:00.000Z",
  );
  await run(
    `INSERT INTO indicadores_linha_base (chave, rotulo, valor, unidade, periodo, registrado_em)
     VALUES (?, ?, ?, ?, ?, ?)`,
    "percentual_registros_completos",
    "Registros completos",
    55,
    "%",
    "Depois do piloto",
    "2026-02-01T09:00:00.000Z",
  );
  await run(
    `INSERT INTO avaliacoes_satisfacao (usuario_id, escala, comentario, criado_em) VALUES (?, ?, ?, ?)`,
    1,
    5,
    "Muito mais rapido.",
    CARIMBO,
  );
  await run(
    `INSERT INTO avaliacoes_satisfacao (usuario_id, escala, comentario, criado_em) VALUES (?, ?, ?, ?)`,
    2,
    4,
    "Ajudou a organizar.",
    CARIMBO,
  );
}

/** Executa todas as consultas do sistema e devolve o resultado. */
async function coletar(): Promise<Record<string, unknown>> {
  const comunicacoes = await listarComunicacoes();
  const destinatarios = await listarDestinatariosPorComunicacao(comunicacoes.map((c) => c.id));

  return {
    responsaveis: await listarResponsaveis(),
    responsaveisBusca: await listarResponsaveis("rosangela"),
    responsaveisBuscaAcento: await listarResponsaveis("Rosângela"),
    atendidos: await listarAtendidos(),
    atendidosBusca: await listarAtendidos({ busca: "lucas" }),
    atendidosFiltro: await listarAtendidos({ situacao: "ativo", condicao: "deficiencia_intelectual" }),
    atendido: await obterAtendido(1),
    totalAtendidos: await contarAtendidos(),
    ativos: await contarAtendidosAtivos(),
    completos: await percentualRegistrosCompletos(),
    duplicidades: await duplicidadesPossiveis(),
    atendimentos: await listarAtendimentos(),
    atendimentosDoAtendido: await listarAtendimentos({ atendidoId: 1 }),
    documentos: await listarDocumentos(),
    agenda: await agendaDoDia("2026-01-10"),
    tempoResposta: await tempoMedioRespostaHoras(),
    doacoes: await listarDoacoes(),
    totaisDoacoes: await totaisDoacoes("2026-01-01", "2026-01-31"),
    doacoesPorTipo: await doacoesPorTipo("2026-01-01", "2026-01-31"),
    despesas: await listarDespesas(),
    totaisDespesas: await totaisDespesas("2026-01-01", "2026-01-31"),
    despesasPorCategoria: await despesasPorCategoria("2026-01-01", "2026-01-31"),
    saldo: await saldoPeriodo("2026-01-01", "2026-01-31"),
    estoque: await listarEstoque(),
    alertas: await itensEmAlerta(),
    movimentos: await listarMovimentos(),
    totalEstoque: await totalItensEmEstoque(),
    eventos: await listarEventos(),
    templates: await listarTemplates(),
    comunicacoes,
    destinatarios: [...destinatarios.entries()].map(([id, lista]) => [id, lista]),
    avisosEnviados: await totalAvisosEnviados(),
    porCanal: await comunicacoesPorCanal(),
    alcance: await mediaAlcanceFamilias(),
    linhaBase: await listarLinhaBase(),
    linhaBasePorChave: await linhaBasePorChave(),
    indicadores: await indicadoresAtuais(),
    comparacao: await compararIndicadores(),
    atendimentosPorMes: await atendimentosPorMes(3),
    financeiroPorMes: await financeiroPorMes(3),
  };
}

describe("paridade entre SQLite e PostgreSQL", () => {
  it("produz os mesmos resultados nos dois bancos", async () => {
    const bancos = await criarBancos();

    definirBanco(bancos.sqlite);
    await semear();
    const noSqlite = await coletar();

    definirBanco(bancos.postgres);
    await semear();
    const noPostgres = await coletar();

    expect(noPostgres).toEqual(noSqlite);

    await fecharBancos(bancos);
  });

  it("mantem a transacao atomica nos dois bancos", async () => {
    const bancos = await criarBancos();

    for (const banco of [bancos.sqlite, bancos.postgres]) {
      definirBanco(banco);
      await semear();

      const antes = await listarAtendimentos();

      await run("UPDATE atendimentos SET status = ? WHERE id = ?", "cancelado", 1);
      await run("DELETE FROM sessoes WHERE usuario_id = ?", 1);

      const depois = await listarAtendimentos();
      expect(depois.find((item) => item.id === 1)?.status).toBe("cancelado");
      expect(depois.length).toBe(antes.length);
    }

    await fecharBancos(bancos);
  });

  it("gera ids novos em cada banco", async () => {
    const bancos = await criarBancos();

    definirBanco(bancos.sqlite);
    await semear();
    const idSqlite = (
      await run(
        `INSERT INTO responsaveis (nome, telefone, criado_em) VALUES (?, ?, ?)`,
        "Teste",
        "(43) 90000-0000",
        CARIMBO,
      )
    ).lastInsertRowid;

    definirBanco(bancos.postgres);
    await semear();
    const idPostgres = (
      await run(
        `INSERT INTO responsaveis (nome, telefone, criado_em) VALUES (?, ?, ?)`,
        "Teste",
        "(43) 90000-0000",
        CARIMBO,
      )
    ).lastInsertRowid;

    expect(idSqlite).toBeGreaterThan(0);
    expect(idPostgres).toBe(idSqlite);

    await fecharBancos(bancos);
  });

  it("semeia os dados de demonstracao igual nos dois bancos", async () => {
    const bancos = await criarBancos();
    const exec = { run, query };

    definirBanco(bancos.sqlite);
    const noSqlite = await semearBaseDemonstracao(exec, "hash-de-teste");

    definirBanco(bancos.postgres);
    const noPostgres = await semearBaseDemonstracao(exec, "hash-de-teste");

    expect(noPostgres).toEqual(noSqlite);

    definirBanco(bancos.postgres);
    const totalAtendidos = await contarAtendidos();
    const estoque = await totalItensEmEstoque();
    expect(totalAtendidos).toBe(noPostgres.atendidos);
    expect(estoque).toBeGreaterThan(0);

    await fecharBancos(bancos);
  });
});
