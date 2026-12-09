import { driverDoBanco, executar } from "../src/lib/db/client";

/**
 * Limpeza do banco, compartilhada entre os scripts `db:seed` e `db:reset`.
 *
 * A ordem respeita as dependencias entre tabelas e, no PostgreSQL, o
 * `CASCADE` derruba as referencias em uma unica operacao.
 */

/** Tabelas do sistema, da mais dependente para a menos. */
export const TABELAS = [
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

/** Apaga todos os dados, preservando o esquema. */
export async function limparBanco(): Promise<void> {
  if ((await driverDoBanco()) === "postgres") {
    await executar(`TRUNCATE TABLE ${TABELAS.join(", ")} RESTART IDENTITY CASCADE;`);
    return;
  }

  for (const tabela of TABELAS) {
    await executar(`DELETE FROM ${tabela};`);
    await executar(`DELETE FROM sqlite_sequence WHERE name = '${tabela}';`);
  }
}
