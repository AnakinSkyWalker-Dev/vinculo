/**
 * Gera uma copia de seguranca do banco de dados pela linha de comando.
 * Execute com: pnpm backup
 */
import { criarBackup } from "../src/lib/backup";

async function main(): Promise<void> {
  const resultado = await criarBackup();

  if (!resultado.ok) {
    console.error(`Falha ao gerar o backup: ${resultado.erro}`);
    process.exit(1);
  }

  console.log(`Backup gerado: data/backups/${resultado.arquivo}`);
  console.log(`Tamanho: ${(resultado.tamanho / 1024).toFixed(1)} KB`);
}

void main();
