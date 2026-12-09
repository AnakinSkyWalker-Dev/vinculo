/**
 * Gera uma copia de seguranca do banco de dados pela linha de comando.
 * Execute com: npm run backup
 */
import { mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { db } from "../src/lib/db/client";

const destino = path.join(process.cwd(), "data", "backups");
mkdirSync(destino, { recursive: true });

const carimbo = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const arquivo = path.join(destino, `vinculo-backup-${carimbo}.db`);

db.exec(`VACUUM INTO '${arquivo.replace(/'/g, "''")}'`);

const tamanho = statSync(arquivo).size;
console.log(`Backup gerado: ${arquivo}`);
console.log(`Tamanho: ${(tamanho / 1024).toFixed(1)} KB`);
