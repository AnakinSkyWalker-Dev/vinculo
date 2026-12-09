/**
 * Apaga todos os dados do banco, preservando o esquema.
 * Execute com: pnpm db:reset
 */
import { limparBanco, TABELAS } from "./limpeza";

async function main(): Promise<void> {
  await limparBanco();

  console.log(`Banco limpo: ${TABELAS.length} tabelas esvaziadas.`);
  console.log("Execute `pnpm db:seed` para recriar os dados de demonstracao.");
}

void main();
