import { mkdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { query, run, now, driverDoBanco } from "@/lib/db/client";

const BACKUP_DIR = path.join(process.cwd(), "data", "backups");

/**
 * Tabelas que fazem parte da copia de seguranca.
 *
 * `sessoes` fica de fora de proposito: sao credenciais temporarias e nao
 * precisam sobreviver a uma restauracao.
 */
const TABELAS_BACKUP = [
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
  "auditoria",
];

/**
 * Copia de seguranca do banco de dados.
 *
 * O sistema usa SQLite com modo WAL, portanto o backup exige copiar o arquivo
 * principal E os arquivos de write-ahead log. Uma copia apenas do arquivo .db
 * pode ficar inconsistente. Aqui usamos a API de backup nativa do SQLite
 * (`VACUUM INTO`), que produz uma copia consistente mesmo com o banco em uso.
 *
 * No PostgreSQL hospedado nao ha arquivo local: a copia e um despejo em JSON
 * com o conteudo das tabelas. O backup oficial do PostgreSQL e feito pelo
 * proprio servico (PITR e branches), mas o despejo permite levar os dados
 * para outro servidor.
 */
export async function criarBackup(): Promise<
  { ok: true; arquivo: string; tamanho: number } | { ok: false; erro: string }
> {
  try {
    mkdirSync(BACKUP_DIR, { recursive: true });

    const carimbo = new Date()
      .toISOString()
      .replace(/[:.]/g, "-")
      .slice(0, 19);
    const postgres = (await driverDoBanco()) === "postgres";
    const nome = postgres
      ? `vinculo-backup-${carimbo}.json`
      : `vinculo-backup-${carimbo}.db`;
    const destino = path.join(BACKUP_DIR, nome);

    if (postgres) {
      const conteudo: Record<string, unknown[]> = {};
      for (const tabela of TABELAS_BACKUP) {
        conteudo[tabela] = await query(`SELECT * FROM ${tabela}`);
      }
      writeFileSync(destino, JSON.stringify(conteudo, null, 2), "utf8");
    } else {
      // API de backup nativa: copia consistente mesmo com escritas concorrentes.
      await run(`VACUUM INTO '${destino.replace(/'/g, "''")}'`);
    }

    const tamanho = statSync(destino).size;
    await run(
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
