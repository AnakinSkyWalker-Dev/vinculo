/**
 * Popular o banco de dados com dados ficticios e anonimizados.
 *
 * IMPORTANTE (alinhado ao relatorio PIESC, secao 2.5 - Materiais e Metodos):
 * todos os dados abaixo sao INVENTADOS para o piloto. Nomes de pessoas
 * atendidas, responsaveis e doadores sao ficticios e nao correspondem a
 * pessoas reais. O proposito e permitir testar o sistema, medir indicadores e
 * treinar a equipe antes do uso real, com autorizacao previa da direcao.
 *
 * Os dados ficam em `scripts/dados-demo.ts` e sao usados apenas por este
 * script: a aplicacao nao semeia nada sozinha. Em producao o sistema comeca
 * vazio, apenas com o usuario inicial definido no ambiente.
 *
 * Execute com: pnpm db:seed
 */
import { db, query } from "../src/lib/db/client";
import { semearBaseDemonstracao } from "./dados-demo";
import { gerarHashSenha } from "../src/lib/auth/senha";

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
/* Main                                                                        */
/* -------------------------------------------------------------------------- */

console.log("Populando o banco Vínculo com dados fictícios e anonimizados...");
console.log(`Banco: ${process.env.VINCULO_DB_PATH ?? "data/vinculo.db"}`);

limpar();

const resumo = semearBaseDemonstracao(
  (sql, ...params) => {
    const stmt = db.prepare(sql);
    const result = stmt.run(...(params as never[]));
    return { changes: Number(result.changes), lastInsertRowid: Number(result.lastInsertRowid) };
  },
  gerarHashSenha(SENHA_PADRAO),
);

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
console.log(`Atendidos inseridos: ${resumo.atendidos}. Atendimentos: ${resumo.atendimentos}.`);
console.log("Todos os dados são fictícios. Substitua-os antes de qualquer uso real.");
