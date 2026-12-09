/**
 * Apaga todos os dados do banco, preservando o esquema.
 * Execute com: npm run db:reset
 */
import { db } from "../src/lib/db/client";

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

console.log(`Banco limpo: ${tabelas.length} tabelas esvaziadas.`);
console.log("Execute `npm run db:seed` para recriar os dados de demonstracao.");
