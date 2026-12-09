import { copyFileSync, mkdirSync, existsSync, statSync } from "node:fs";
import path from "node:path";
import { db, getDbPath, now, run } from "@/lib/db/client";

const BACKUP_DIR = path.join(process.cwd(), "data", "backups");

/**
 * Copia de seguranca do banco de dados.
 *
 * O sistema usa SQLite com modo WAL, portanto o backup exige copiar o arquivo
 * principal E os arquivos de write-ahead log. Uma copia apenas do arquivo .db
 * pode ficar inconsistente. Aqui usamos a API de backup nativa do SQLite,
 * que produz uma copia consistente mesmo com o banco em uso.
 */
export function criarBackup(): { ok: true; arquivo: string; tamanho: number } | { ok: false; erro: string } {
  try {
    mkdirSync(BACKUP_DIR, { recursive: true });

    const carimbo = new Date()
      .toISOString()
      .replace(/[:.]/g, "-")
      .slice(0, 19);
    const nome = `vinculo-backup-${carimbo}.db`;
    const destino = path.join(BACKUP_DIR, nome);

    // API de backup nativa: copia consistente mesmo com escritas concorrentes.
    db.exec(`VACUUM INTO '${destino.replace(/'/g, "''")}'`);

    const tamanho = statSync(destino).size;
    run(
      "INSERT INTO backups (arquivo, tamanho, registrado_em) VALUES (?, ?, ?)",
      nome,
      tamanho,
      now(),
    );

    return { ok: true, arquivo: nome, tamanho };
  } catch (erro) {
    return {
      ok: false,
      erro: erro instanceof Error ? erro.message : "Falha ao gerar o backup.",
    };
  }
}

/** Copia manual do arquivo do banco (usada pelo script de linha de comando). */
export function copiarBanco(destino: string): string {
  mkdirSync(path.dirname(destino), { recursive: true });
  if (existsSync(destino)) {
    copyFileSync(destino, `${destino}.antigo`);
  }
  copyFileSync(getDbPath(), destino);
  return destino;
}
