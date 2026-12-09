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
 * O script funciona nos dois bancos: com `DATABASE_URL` definido popula o
 * PostgreSQL; sem ele, popula o SQLite local.
 *
 * Execute com: pnpm db:seed
 */
import { driverDoBanco, query, run } from "../src/lib/db/client";
import { semearBaseDemonstracao } from "../src/lib/db/dados-demo";
import { limparBanco } from "./limpeza";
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
/* Main                                                                        */
/* -------------------------------------------------------------------------- */

async function main(): Promise<void> {
  console.log("Populando o banco Vínculo com dados fictícios e anonimizados...");
  console.log(`Banco: ${(await driverDoBanco()) === "postgres" ? "PostgreSQL" : "SQLite local"}`);

  await limparBanco();

  const resumo = await semearBaseDemonstracao(
    { run, query },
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
    const total = (await query<{ n: number }>(`SELECT COUNT(*) AS n FROM ${tabela}`))[0]?.n ?? 0;
    console.log(`${tabela.padEnd(30)} ${total}`);
  }

  console.log(`\nAcesso: direcao@apae.pr / ${SENHA_PADRAO}`);
  console.log(`Atendidos inseridos: ${resumo.atendidos}. Atendimentos: ${resumo.atendimentos}.`);
  console.log("Todos os dados são fictícios. Substitua-os antes de qualquer uso real.");
}

void main();
