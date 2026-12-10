/**
 * Gera uma copia de seguranca do banco de dados pela linha de comando.
 *
 * O arquivo fica em `data/backups`. Execute com: pnpm backup
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { criarBackup } from "../src/lib/backup";

async function main(): Promise<void> {
  const resultado = await criarBackup();

  if (!resultado.ok) {
    console.error(`Falha ao gerar o backup: ${resultado.erro}`);
    process.exit(1);
  }

  const { backup } = resultado;

  // A gravacao em `data/backups` ja foi tentada pela biblioteca; quando o
  // diretorio nao aceita escrita, o script garante o arquivo em outro lugar.
  let destino = backup.caminho;
  if (!destino) {
    destino = path.join(process.cwd(), backup.arquivo);
    writeFileSync(destino, Buffer.from(backup.conteudo, "base64"));
  }

  console.log(`Backup gerado: ${backup.arquivo}`);
  console.log(`Tamanho: ${(backup.tamanho / 1024).toFixed(1)} KB`);
  console.log(`Arquivo: ${destino}`);
}

void main();
