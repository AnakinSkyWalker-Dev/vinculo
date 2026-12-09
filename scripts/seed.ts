/**
 * Popular o banco de dados com dados ficticios e anonimizados.
 *
 * IMPORTANTE (alinhado ao relatorio PIESC, secao 2.5 - Materiais e Metodos):
 * todos os dados abaixo sao INVENTADOS para o piloto. Nomes de pessoas
 * atendidas, responsaveis e doadores sao ficticios e nao correspondem a
 * pessoas reais. O proposito e permitir testar o sistema, medir indicadores e
 * treinar a equipe antes do uso real, com autorizacao previa da direcao.
 *
 * Execute com: npm run db:seed
 */
import { db, run, query, now } from "../src/lib/db/client";
import { gerarHashSenha } from "../src/lib/auth";

/**
 * Senha dos usuarios de demonstracao.
 *
 * Em producao a senha vem do ambiente (`VINCULO_SENHA_SEED`): uma senha fixa
 * no codigo seria uma credencial publica, conhecida por qualquer pessoa com
 * acesso ao repositorio.
 */
const SENHA_PADRAO =
  process.env.VINCULO_SENHA_SEED ??
  (process.env.NODE_ENV === "production" ? "" : "vinculo@2026");

if (!SENHA_PADRAO) {
  console.error(
    "Defina VINCULO_SENHA_SEED no ambiente antes de semear um banco de producao.",
  );
  process.exit(1);
}

function data(ano: number, mes: number, dia: number): string {
  return `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

function diasAtras(dias: number): string {
  const d = new Date();
  d.setDate(d.getDate() - dias);
  return d.toLocaleDateString("sv-SE");
}

/**
 * Data de um dia do mes corrente (limitada ao ultimo dia do mes).
 * Garante que a demonstracao sempre tenha lancamentos no mes atual.
 */
function diaDoMesAtual(dia: number): string {
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = hoje.getMonth() + 1;
  const ultimoDia = new Date(ano, mes, 0).getDate();
  const d = Math.max(1, Math.min(dia, ultimoDia));
  return data(ano, mes, d);
}

/* -------------------------------------------------------------------------- */
/* Limpeza                                                                     */
/* -------------------------------------------------------------------------- */

function limpar() {
  const tabelas = [
    "auditoria",
    "backups",
    "avaliacoes_satisfacao",
    "indicadores_linha_base",
    "comunicacoes_destinatarios",
    "comunicacoes",
    "templates",
    "eventos_agenda",
    "movimentos_estoque",
    "itens_estoque",
    "despesas",
    "doacoes",
    "documentos",
    "atendimentos",
    "atendidos",
    "responsaveis",
    "sessoes",
    "usuarios",
  ];
  db.exec("PRAGMA foreign_keys = OFF;");
  for (const tabela of tabelas) {
    db.exec(`DELETE FROM ${tabela};`);
    db.exec(`DELETE FROM sqlite_sequence WHERE name = '${tabela}';`);
  }
  db.exec("PRAGMA foreign_keys = ON;");
  console.log("Tabelas limpas.");
}

/* -------------------------------------------------------------------------- */
/* Dados                                                                       */
/* -------------------------------------------------------------------------- */

const USUARIOS = [
  { nome: "Ana Beatriz Ferreira", email: "direcao@apae.pr", papel: "direcao", telefone: "(43) 99920-4002" },
  { nome: "Cláudio Roberto Lima", email: "secretaria@apae.pr", papel: "secretaria", telefone: "(43) 99810-2233" },
  { nome: "Juliana Marques Rocha", email: "pedagogico@apae.pr", papel: "pedagogico", telefone: "(43) 99740-8811" },
  { nome: "Marcos Vinícius Alves", email: "saude@apae.pr", papel: "saude", telefone: "(43) 99650-7788" },
  { nome: "Patricia Souza Nunes", email: "familia@apae.pr", papel: "familia", telefone: "(43) 99530-1122" },
  { nome: "Doador Anonimo", email: "doador@apae.pr", papel: "doador", telefone: "(43) 99400-5566" },
];

const RESPONSAVEIS = [
  { nome: "Rosangela Maria Souza", cpf: "012.345.678-90", telefone: "(43) 99810-1122", vinculo: "mae", email: "rosangela.souza@email.com" },
  { nome: "Joao Pedro Ferreira", cpf: "234.567.890-11", telefone: "(43) 99720-3344", vinculo: "pai", email: "joao.ferreira@email.com" },
  { nome: "Elaine Cristina Dias", cpf: "345.678.901-22", telefone: "(43) 99640-5566", vinculo: "responsavel_legal", email: "elaine.dias@email.com" },
  { nome: "Sebastiao Oliveira", cpf: "456.789.012-33", telefone: "(43) 99510-7788", vinculo: "avo", email: "sebastiao.oliveira@email.com" },
  { nome: "Marta Regina Alves", cpf: "567.890.123-44", telefone: "(43) 99420-9900", vinculo: "mae", email: "marta.alves@email.com" },
  { nome: "Ricardo Antonio Pires", cpf: "678.901.234-55", telefone: "(43) 99330-4455", vinculo: "pai", email: "ricardo.pires@email.com" },
];

const ATENDIDOS = [
  { nome: "Lucas Oliveira Souza", nasc: "2014-05-12", sexo: "masculino", condicao: "deficiencia_intelectual", cid: "F84.0", responsavel: 0, bairro: "Centro" },
  { nome: "Beatriz Ferreira Lima", nasc: "2012-11-03", sexo: "feminino", condicao: "deficiencia_intelectual", cid: "F84.0", responsavel: 1, bairro: "Vila Nova" },
  { nome: "Gabriel Dias Rocha", nasc: "2016-02-20", sexo: "masculino", condicao: "autismo", cid: "F84.0", responsavel: 2, bairro: "Jardim Aurora" },
  { nome: "Helena Souza Nunes", nasc: "2010-08-17", sexo: "feminino", condicao: "deficiencia_multiple", cid: "G80.9", responsavel: 3, bairro: "Centro" },
  { nome: "Miguel Oliveira Alves", nasc: "2018-09-30", sexo: "masculino", condicao: "atraso_do_desenvolvimento", cid: "F82", responsavel: 4, bairro: "Bela Vista" },
  { nome: "Isabela Pires Nunes", nasc: "2013-04-08", sexo: "feminino", condicao: "paralisia_cerebral", cid: "G80", responsavel: 5, bairro: "Jardim Aurora" },
  { nome: "Thiago Souza Martins", nasc: "2015-12-25", sexo: "masculino", condicao: "deficiencia_intelectual", cid: "F84.9", responsavel: 0, bairro: "Vila Nova" },
  { nome: "Camila Ferreira Dias", nasc: "2009-01-14", sexo: "feminino", condicao: "deficiencia_auditiva", cid: "H90.3", responsavel: 1, bairro: "Centro" },
  { nome: "Enzo Oliveira Rocha", nasc: "2020-06-05", sexo: "masculino", condicao: "autismo", cid: "F84.0", responsavel: 2, bairro: "Bela Vista" },
  { nome: "Manuela Pires Alves", nasc: "2017-03-22", sexo: "feminino", condicao: "deficiencia_intelectual", cid: "F84.0", responsavel: 3, bairro: "Vila Nova" },
  { nome: "Pedro Henrique Dias", nasc: "2006-10-11", sexo: "masculino", condicao: "deficiencia_visual", cid: "H54.7", responsavel: 4, bairro: "Jardim Aurora" },
  { nome: "Alice Souza Rocha", nasc: "2011-07-19", sexo: "feminino", condicao: "deficiencia_intelectual", cid: "F84.0", responsavel: 5, bairro: "Centro" },
];

const DOADORES = [
  { nome: "Padaria São José LTDA", tipo: "pessoa_juridica", documento: "12.345.678/0001-90", valor: 1500, forma: "pix" },
  { nome: "Cooperativa de Produtores", tipo: "pessoa_juridica", documento: "23.456.789/0001-01", valor: 3200, forma: "transferencia" },
  { nome: "Carlos Eduardo Ramos", tipo: "pessoa_fisica", documento: "456.789.123-00", valor: 250, forma: "pix" },
  { nome: "Mercado Bom Preco", tipo: "pessoa_juridica", documento: "34.567.890/0001-23", valor: 890.5, forma: "dinheiro" },
  { nome: "Doação anônima", tipo: "anonimo", documento: null, valor: 500, forma: "dinheiro" },
  { nome: "Prefeitura de Manoel Ribas", tipo: "governo", documento: "78.398.254/0001-51", valor: 12000, forma: "transferencia" },
  { nome: "Rede de Farmácias Popular", tipo: "pessoa_juridica", documento: "45.678.901/0001-34", valor: 2150.75, forma: "pix" },
  { nome: "Helena Marques Prado", tipo: "pessoa_fisica", documento: "567.890.123-11", valor: 180, forma: "pix" },
];

const ITENS_ESTOQUE = [
  { nome: "Papel sulfite A4 (resma)", categoria: "Material de consumo", unidade: "resma", minimo: 10 },
  { nome: "Caneta esferográfica", categoria: "Material de consumo", unidade: "un", minimo: 20 },
  { nome: "Cola bastão", categoria: "Material de consumo", unidade: "un", minimo: 15 },
  { nome: "Tinta para impressora", categoria: "Material de consumo", unidade: "un", minimo: 3 },
  { nome: "Material pedagógico - massinha", categoria: "Material pedagógico", unidade: "kit", minimo: 5 },
  { nome: "Tesoura sem ponta", categoria: "Material pedagógico", unidade: "un", minimo: 10 },
  { nome: "Lencol de cama", categoria: "Equipamento", unidade: "un", minimo: 5 },
  { nome: "Cadeira ergonômica", categoria: "Equipamento", unidade: "un", minimo: 2 },
];

const TEMPLATES = [
  {
    titulo: "Lembrete de atendimento",
    canal: "whatsapp",
    categoria: "rotina",
    conteudo:
      "Olá, {{nome}}! Passando para lembrar do atendimento de {{atendido}} em {{data}}. " +
      "Caso precise remarcar, é só responder esta mensagem. Até breve! " +
      "— {{instituicao}}",
  },
  {
    titulo: "Aviso de recesso",
    canal: "whatsapp",
    categoria: "evento",
    conteudo:
      "Olá, {{nome}}! Informamos que a APAE de Manoel Ribas terá recesso no dia {{data}}. " +
      "As atividades e atendimentos serão retomados no dia seguinte. " +
      "Em caso de dúvidas, fale com a secretaria. — {{instituicao}}",
  },
  {
    titulo: "Campanha de doação de materiais",
    canal: "whatsapp",
    categoria: "campanha",
    conteudo:
      "Olá, {{nome}}! Nossa campanha de materiais está pedindo doações de material escolar " +
      "(canetas, cadernos e papel). Qualquer doação ajuda a manter as atividades " +
      "das turmas. Obrigado pela ajuda! — {{instituicao}}",
  },
  {
    titulo: "Orientação sobre rotina",
    canal: "whatsapp",
    categoria: "orientacao",
    conteudo:
      "Olá, {{nome}}! Enviamos algumas orientações sobre a rotina de {{atendido}} para " +
      "ajudar a manter a consistência dos hábitos em casa. Podemos conversar na próxima " +
      "reunião. — {{instituicao}}",
  },
  {
    titulo: "Convite para reunião de famílias",
    canal: "whatsapp",
    categoria: "evento",
    conteudo:
      "Olá, {{nome}}! Convidamos você para a reunião de famílias em {{data}}. " +
      "A presença de cada família é muito importante para o acompanhamento do desenvolvimento. " +
      "— {{instituicao}}",
  },
  {
    titulo: "Pesquisa de satisfação",
    canal: "whatsapp",
    categoria: "pesquisa",
    conteudo:
      "Olá, {{nome}}! Gostaríamos de saber sua opinião sobre a plataforma da instituição. " +
      "De 1 a 5, o quanto ela facilitou o seu dia a dia? Responda com o número. " +
      "— {{instituicao}}",
  },
];

/* -------------------------------------------------------------------------- */
/* Execucao                                                                    */
/* -------------------------------------------------------------------------- */

function inserirUsuarios(): number[] {
  const ids: number[] = [];
  const hash = gerarHashSenha(SENHA_PADRAO);
  for (const u of USUARIOS) {
    const r = run(
      `INSERT INTO usuarios (nome, email, senha_hash, papel, telefone, ativo, criado_em)
       VALUES (?, ?, ?, ?, ?, 1, ?)`,
      u.nome,
      u.email,
      hash,
      u.papel,
      u.telefone,
      now(),
    );
    ids.push(r.lastInsertRowid);
  }
  console.log(`${ids.length} usuários criados (senha: ${SENHA_PADRAO}).`);
  return ids;
}

function inserirResponsaveis(): number[] {
  const ids: number[] = [];
  for (const r of RESPONSAVEIS) {
    const res = run(
      `INSERT INTO responsaveis (nome, cpf, telefone, email, vinculo, endereco, criado_em)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      r.nome,
      r.cpf,
      r.telefone,
      r.email,
      r.vinculo,
      "Rua das Flores, 100 — Manoel Ribas/PR",
      now(),
    );
    ids.push(res.lastInsertRowid);
  }
  console.log(`${ids.length} responsaveis cadastrados.`);
  return ids;
}

function inserirAtendidos(responsavelIds: number[]): number[] {
  const ids: number[] = [];
  for (const [i, a] of ATENDIDOS.entries()) {
    const codigo = `ATD-${String(i + 1).padStart(4, "0")}`;
    const res = run(
      `INSERT INTO atendidos
        (codigo, nome, data_nascimento, sexo, condicao, cid, endereco, bairro, municipio, uf,
         telefone, email, responsavel_id, situacao, observacoes, consentimento_imagem,
         consentimento_lgpd, criado_em, atualizado_em)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Manoel Ribas', 'PR', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      codigo,
      a.nome,
      a.nasc,
      a.sexo,
      a.condicao,
      a.cid,
      "Rua sem numero — Manoel Ribas/PR",
      a.bairro,
      "(43) 99800-0000",
      null,
      responsavelIds[a.responsavel],
      "ativo",
      i % 5 === 0 ? "Necessita de apoio para atividades de rotina." : null,
      1,
      1,
      now(),
      now(),
    );
    ids.push(res.lastInsertRowid);
  }
  console.log(`${ids.length} atendidos cadastrados.`);
  return ids;
}

function inserirAtendimentos(atendidosIds: number[], usuariosIds: number[]): void {
  const tipos = [
    "pedagogico",
    "fonoaudiologico",
    "psicopedagogico",
    "fisioterapia",
    "terapia_ocupacional",
    "assistencia_social",
  ];
  const locais = ["Sala 1", "Sala 2", "Sala 3", "Ateliê", "Sala de terapia", "Sala de atendimento"];
  const status = ["realizado", "realizado", "realizado", "agendado", "faltou", "cancelado"];

  let total = 0;
  for (let dia = 120; dia >= 0; dia -= 3) {
    for (let t = 0; t < tipos.length; t += 1) {
      const atendidoId = atendidosIds[(dia + t) % atendidosIds.length];
      const usuarioId = usuariosIds[2 + (t % 3)];
      const hora = `${String(8 + t).padStart(2, "0")}:${(dia % 2 === 0 ? "00" : "30")}`;
      run(
        `INSERT INTO atendimentos
          (atendido_id, usuario_id, tipo, data, hora_inicio, hora_fim, local, status, descricao, observacoes, criado_em)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        atendidoId,
        usuarioId,
        tipos[t],
        diasAtras(dia),
        hora,
        `${String(9 + t).padStart(2, "0")}:00`,
        locais[t],
        status[(dia + t) % status.length],
        "Atendimento realizado conforme plano pedagógico individual.",
        null,
        now(),
      );
      total += 1;
    }
  }
  console.log(`${total} atendimentos registrados.`);
}

function inserirDocumentos(atendidosIds: number[], usuariosIds: number[]): void {
  const docs = [
    { titulo: "Plano pedagógico individual 2026", tipo: "Plano pedagógico", entidade: "atendido" },
    { titulo: "Declaracao de matricula", tipo: "Declaracao", entidade: "atendido" },
    { titulo: "Laudo de acompanhamento pedagógico", tipo: "Laudo", entidade: "atendido" },
    { titulo: "Ata de reunião de famílias - 1º semestre", tipo: "Ata", entidade: "geral" },
    { titulo: "Termo de consentimento de imagem", tipo: "Consentimento", entidade: "atendido" },
    { titulo: "Relatório de atuação social anual", tipo: "Relatório", entidade: "geral" },
  ];
  for (const [i, d] of docs.entries()) {
    const entidadeId =
      d.entidade === "atendido" ? atendidosIds[i % atendidosIds.length] : null;
    run(
      `INSERT INTO documentos (entidade_tipo, entidade_id, titulo, tipo, descricao, arquivo_url, usuario_id, criado_em)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      d.entidade,
      entidadeId,
      d.titulo,
      d.tipo,
      "Documento referenciado para acompanhamento institucional.",
      null,
      usuariosIds[i % usuariosIds.length],
      now(),
    );
  }
  console.log(`${docs.length} documentos registrados.`);
}

function inserirFinanceiro(usuariosIds: number[]): void {
  let doacoes = 0;
  // A penultima doacao fica no mes corrente para o painel exibir saldo real.
  const ultimoDoador = DOADORES.length - 1;
  for (const [i, d] of DOADORES.entries()) {
    const dataDoacao =
      i === ultimoDoador - 1 ? diaDoMesAtual(8) : diasAtras(150 - i * 12);
    run(
      `INSERT INTO doacoes (tipo, doador_nome, doador_tipo, documento, contato, valor, descricao, data, forma, status, usuario_id, criado_em)
       VALUES ('financeira', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      d.nome,
      d.tipo,
      d.documento,
      "Contato via secretaria",
      d.valor,
      "Doação financeira registrada no sistema.",
      dataDoacao,
      d.forma,
      i % 5 === 4 ? "registrada" : "confirmada",
      usuariosIds[1],
      now(),
    );
    doacoes += 1;
  }

  // Doacoes em material
  const materiais = [
    { nome: "Escola Bom Futuro", valor: 800, descricao: "Material escolar e histórico" },
    { nome: "Cooperativa Solidária", valor: 1250, descricao: "Cesta de materiais pedagógicos" },
    { nome: "Farmácia Popular", valor: 460, descricao: "Material de higiene e primeiros socorros" },
  ];
  for (const [i, m] of materiais.entries()) {
    run(
      `INSERT INTO doacoes (tipo, doador_nome, doador_tipo, documento, contato, valor, descricao, data, forma, status, usuario_id, criado_em)
       VALUES ('material', ?, 'pessoa_juridica', NULL, 'Entrega na instituição', ?, ?, ?, 'dinheiro', 'confirmada', ?, ?)`,
      m.nome,
      m.valor,
      m.descricao,
      diasAtras(90 - i * 20),
      usuariosIds[1],
      now(),
    );
    doacoes += 1;
  }

  const despesas = [
    { descricao: "Compra de papel sulfite e materiais de escrita", categoria: "material_consumivel", valor: 480.9 },
    { descricao: "Distribuição de lanches - merenda semanal", categoria: "alimentacao", valor: 1850 },
    { descricao: "Manutenção de impressora e computador da secretaria", categoria: "manutencao", valor: 620 },
    { descricao: "Combustível para visitas domiciliares", categoria: "transporte", valor: 940.5 },
    { descricao: "Cadeira ergonômica para a sala de terapia", categoria: "equipamento", valor: 1250 },
    { descricao: "Semana de integração - Florianópolis", categoria: "evento", valor: 3800 },
    { descricao: "Curso de capacitação em registros administrativos", categoria: "capacitacao", valor: 720 },
    { descricao: "Serviço de manutenção predial", categoria: "servicos", valor: 2100 },
    { descricao: "Kit de material pedagógico - turmas", categoria: "material_consumivel", valor: 1650.25 },
    { descricao: "Aluguel de barraca para mutirão de materiais", categoria: "evento", valor: 890 },
  ];

  // A ultima despesa fica no mes corrente, de forma que o saldo do mes feche positivo.
  const ultimaDespesa = despesas.length - 1;
  for (const [i, d] of despesas.entries()) {
    const dataDespesa =
      i === ultimaDespesa ? diaDoMesAtual(6) : diasAtras(140 - i * 12);
    run(
      `INSERT INTO despesas (descricao, categoria, valor, data, forma_pagamento, fornecedor, documento, status, responsavel_id, criado_em)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      d.descricao,
      d.categoria,
      d.valor,
      dataDespesa,
      i % 3 === 0 ? "dinheiro" : i % 3 === 1 ? "pix" : "transferencia",
      "Fornecedor local",
      `NF-${2026}${String(i + 1).padStart(4, "0")}`,
      i % 6 === 5 ? "registrada" : "paga",
      usuariosIds[1],
      now(),
    );
  }

  console.log(`${doacoes} doacoes e ${despesas.length} despesas registradas.`);
}

function inserirEstoque(usuariosIds: number[]): void {
  const itemIds: number[] = [];
  for (const i of ITENS_ESTOQUE) {
    const res = run(
      `INSERT INTO itens_estoque (nome, categoria, unidade, quantidade_minima, criado_em)
       VALUES (?, ?, ?, ?, ?)`,
      i.nome,
      i.categoria,
      i.unidade,
      i.minimo,
      now(),
    );
    itemIds.push(res.lastInsertRowid);
  }

  for (const [i, itemId] of itemIds.entries()) {
    const entrada = 8 + ((i * 5) % 25);
    run(
      `INSERT INTO movimentos_estoque (item_id, tipo, quantidade, origem, usuario_id, data, observacao, criado_em)
       VALUES (?, 'entrada', ?, 'Doacao', ?, ?, ?, ?)`,
      itemId,
      entrada,
      usuariosIds[1],
      diasAtras(70 - i * 4),
      "Entrada por doação",
      now(),
    );
    const saida = Math.max(1, Math.floor(entrada / 2));
    run(
      `INSERT INTO movimentos_estoque (item_id, tipo, quantidade, origem, usuario_id, data, observacao, criado_em)
       VALUES (?, 'saida', ?, 'Uso nas atividades', ?, ?, ?, ?)`,
      itemId,
      saida,
      usuariosIds[3],
      diasAtras(30 - i * 2),
      "Consumo nas turmas",
      now(),
    );
  }
  console.log(`${itemIds.length} itens de estoque cadastrados com movimentos.`);
}

function inserirAgenda(atendidosIds: number[], usuariosIds: number[]): void {
  const eventos = [
    { titulo: "Reunião de famílias - 1º semestre", tipo: "reuniao", dia: 7 },
    { titulo: "Campanha de tickets e rifas", tipo: "campanha", dia: 14 },
    { titulo: "Capacitação: uso do sistema de registros", tipo: "capacitacao", dia: 21 },
    { titulo: "Semana de integração e convivência", tipo: "evento", dia: 28 },
    { titulo: "Visita a domicílio - família Souza", tipo: "visita", dia: 3 },
    { titulo: "Atendimento pedagógico em grupo", tipo: "atendimento", dia: 2 },
  ];

  for (const [i, e] of eventos.entries()) {
    run(
      `INSERT INTO eventos_agenda (titulo, descricao, tipo, data, hora_inicio, hora_fim, local, atendido_id, usuario_id, criado_em)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      e.titulo,
      "Evento do calendario institucional.",
      e.tipo,
      diasAtras(-e.dia),
      "09:00",
      "11:30",
      "Sala de reuniões",
      e.tipo === "visita" ? atendidosIds[0] : null,
      usuariosIds[i % usuariosIds.length],
      now(),
    );
  }
  console.log(`${eventos.length} eventos na agenda.`);
}

function inserirComunicacoes(
  responsaveisIds: number[],
  atendidosIds: number[],
  usuariosIds: number[],
): void {
  for (const t of TEMPLATES) {
    run(
      `INSERT INTO templates (titulo, canal, conteudo, categoria, criado_em) VALUES (?, ?, ?, ?, ?)`,
      t.titulo,
      t.canal,
      t.conteudo,
      t.categoria,
      now(),
    );
  }

  const comunicacoes = [
    { titulo: "Lembrete - reunião de famílias", tipo: "lembrete", dias: 3 },
    { titulo: "Aviso de recesso pedagógico", tipo: "aviso", dias: 12 },
    { titulo: "Campanha de doação de materiais", tipo: "aviso", dias: 25 },
    { titulo: "Pesquisa de satisfação do sistema", tipo: "pesquisa", dias: 40 },
    { titulo: "Convite - semana de integração", tipo: "convite", dias: 55 },
  ];

  for (const [i, c] of comunicacoes.entries()) {
    const status = i === 0 ? "agendado" : i === 3 ? "rascunho" : "enviado";
    const res = run(
      `INSERT INTO comunicacoes (titulo, corpo, canal, tipo, status, data_envio, responsavel_id, criado_em)
       VALUES (?, ?, 'whatsapp', ?, ?, ?, ?, ?)`,
      c.titulo,
      TEMPLATES[i % TEMPLATES.length].conteudo,
      c.tipo,
      status,
      status === "enviado" ? diasAtras(c.dias) : null,
      usuariosIds[1],
      now(),
    );

    const comId = res.lastInsertRowid;
    for (const [j, respId] of responsaveisIds.entries()) {
      const nome = RESPONSAVEIS[j].nome;
      const atendido = ATENDIDOS[j % ATENDIDOS.length].nome;
      const corpo = TEMPLATES[i % TEMPLATES.length].conteudo
        .replace(/\{\{\s*nome\s*\}\}/g, nome.split(" ")[0])
        .replace(/\{\{\s*atendido\s*\}\}/g, atendido)
        .replace(/\{\{\s*data\s*\}\}/g, diasAtras(c.dias))
        .replace(/\{\{\s*instituicao\s*\}\}/g, "APAE de Manoel Ribas");

      const statusDest =
        status === "enviado"
          ? j % 4 === 0
            ? "respondido"
            : j % 3 === 0
              ? "lido"
              : "enviado"
          : "pendente";

      run(
        `INSERT INTO comunicacoes_destinatarios (comunicacao_id, responsavel_id, status, enviado_em, lido_em, respondido_em)
         VALUES (?, ?, ?, ?, ?, ?)`,
        comId,
        respId,
        statusDest,
        status === "enviado" ? diasAtras(c.dias) : null,
        statusDest === "lido" || statusDest === "respondido" ? diasAtras(c.dias - 1) : null,
        statusDest === "respondido" ? diasAtras(c.dias - 2) : null,
      );
      void corpo;
    }
  }
  console.log(`${TEMPLATES.length} modelos e ${comunicacoes.length} comunicações criadas.`);
}

function inserirIndicadores(): void {
  // Linha de base "antes do piloto" (valores de referencia do relatorio).
  const base = [
    { chave: "percentual_registros_completos", valor: 42, periodo: "Antes do piloto — março/2026" },
    { chave: "tempo_medio_busca_minutos", valor: 25, periodo: "Antes do piloto — março/2026" },
    { chave: "duplicidades_erros", valor: 12, periodo: "Antes do piloto — março/2026" },
    { chave: "percentual_despesas_doacoes_registradas", valor: 38, periodo: "Antes do piloto — março/2026" },
    { chave: "tempo_resposta_familias_horas", valor: 72, periodo: "Antes do piloto — março/2026" },
    { chave: "avisos_enviados", valor: 8, periodo: "Antes do piloto — março/2026" },
    { chave: "participacao_treinamento", valor: 0, periodo: "Antes do piloto — março/2026" },
    { chave: "satisfacao_equipe", valor: 2.4, periodo: "Antes do piloto — março/2026" },
  ];

  const rotulos: Record<string, [string, string]> = {
    percentual_registros_completos: ["Registros completos", "%"],
    tempo_medio_busca_minutos: ["Tempo médio para localizar uma informação", "min"],
    duplicidades_erros: ["Duplicidades e erros", "registros"],
    percentual_despesas_doacoes_registradas: ["Despesas e doações registradas", "%"],
    tempo_resposta_familias_horas: ["Tempo de resposta às famílias", "h"],
    avisos_enviados: ["Avisos enviados", "avisos"],
    participacao_treinamento: ["Participação no treinamento", "%"],
    satisfacao_equipe: ["Satisfação da equipe", "1 a 5"],
  };

  for (const b of base) {
    const [rotulo, unidade] = rotulos[b.chave];
    run(
      `INSERT INTO indicadores_linha_base (chave, rotulo, valor, unidade, periodo, registrado_em)
       VALUES (?, ?, ?, ?, ?, ?)`,
      b.chave,
      rotulo,
      b.valor,
      unidade,
      b.periodo,
      now(),
    );
  }
  console.log(`${base.length} indicadores com linha de base registrada.`);
}

function inserirAvaliacoes(usuariosIds: number[]): void {
  const notas = [5, 4, 4, 3, 5, 4];
  const comentarios = [
    "Muito mais rápido para localizar informações.",
    "Ajudou a organizar as doações.",
    "A comunicação com as famílias ficou mais consistente.",
    "Ainda tenho dificuldade em alguns cadastros.",
    "Excelente, a equipe do atendimento adotou com facilidade.",
    "O QR Code facilitou muito o contato.",
  ];
  for (const [i, nota] of notas.entries()) {
    run(
      `INSERT INTO avaliacoes_satisfacao (usuario_id, escala, comentario, criado_em) VALUES (?, ?, ?, ?)`,
      usuariosIds[i % usuariosIds.length],
      nota,
      comentarios[i],
      now(),
    );
  }
  console.log(`${notas.length} avaliações de satisfação registradas.`);
}

/* -------------------------------------------------------------------------- */
/* Main                                                                        */
/* -------------------------------------------------------------------------- */

console.log("Populando o banco Vínculo com dados fictícios e anonimizados...");
console.log(`Banco: ${process.env.VINCULO_DB_PATH ?? "data/vinculo.db"}`);

limpar();
const idsUsuarios = inserirUsuarios();
const idsResponsaveis = inserirResponsaveis();
const idsAtendidos = inserirAtendidos(idsResponsaveis);
inserirAtendimentos(idsAtendidos, idsUsuarios);
inserirDocumentos(idsAtendidos, idsUsuarios);
inserirFinanceiro(idsUsuarios);
inserirEstoque(idsUsuarios);
inserirAgenda(idsAtendidos, idsUsuarios);
inserirComunicacoes(idsResponsaveis, idsAtendidos, idsUsuarios);
inserirIndicadores();
inserirAvaliacoes(idsUsuarios);

console.log("\n--- Resumo ---");
for (const tabela of [
  "usuarios",
  "responsaveis",
  "atendidos",
  "atendimentos",
  "documentos",
  "doacoes",
  "despesas",
  "itens_estoque",
  "movimentos_estoque",
  "eventos_agenda",
  "templates",
  "comunicacoes",
  "comunicacoes_destinatarios",
  "indicadores_linha_base",
  "avaliacoes_satisfacao",
]) {
  const total = query<{ n: number }>(`SELECT COUNT(*) AS n FROM ${tabela}`)[0]?.n ?? 0;
  console.log(`${tabela.padEnd(30)} ${total}`);
}

console.log(`\nAcesso: direcao@apae.pr / ${SENHA_PADRAO}`);
console.log("Todos os dados são fictícios. Substitua-os antes de qualquer uso real.");
