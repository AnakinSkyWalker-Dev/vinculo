import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { query, run, now, driverDoBanco } from "@/lib/db/client";

/**
 * Copia de seguranca do banco de dados.
 *
 * Duas situacoes, um unico comando:
 *
 * - **SQLite** (maquina da instituicao): a copia e o proprio arquivo do
 *   banco, produzido pela API nativa (`VACUUM INTO`), que gera uma copia
 *   consistente mesmo com o banco em uso.
 * - **PostgreSQL** (Neon): nao ha arquivo local. A copia e um despejo em JSON
 *   com o conteudo das tabelas, que o navegador baixa.
 *
 * O arquivo e gravado em `data/backups` quando esse diretorio aceita escrita.
 * Em ambiente hospedado o diretorio do projeto e somente leitura e a
 * gravacao falharia — por isso a gravacao e uma melhoria: mesmo sem ela, a
 * copia e gerada e entregue para download.
 */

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

/** Resultado de uma copia gerada com sucesso. */
export interface BackupGerado {
  /** Nome do arquivo (com extensao). */
  arquivo: string;
  /** Tamanho em bytes. */
  tamanho: number;
  /** Conteudo do arquivo em base64, para download no navegador. */
  conteudo: string;
  /** Tipo do arquivo. */
  tipo: string;
  /** Caminho em disco, quando a copia pode ser guardada localmente. */
  caminho?: string;
}

/** Carimbo de tempo usado no nome do arquivo. */
function carimbo(): string {
  return new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
}

/**
 * Tenta gravar o arquivo em `data/backups`.
 *
 * Devolve o caminho gravado ou `undefined` quando o diretorio nao aceita
 * escrita (ambiente serverless, por exemplo). Nunca lanca: a falta do arquivo
 * em disco nao impede a copia de ser baixada.
 */
function gravarLocalmente(arquivo: string, conteudo: Buffer): string | undefined {
  try {
    mkdirSync(BACKUP_DIR, { recursive: true });
    const destino = path.join(BACKUP_DIR, arquivo);
    writeFileSync(destino, conteudo);
    return destino;
  } catch {
    return undefined;
  }
}

/** Conteudo do banco em JSON, para o PostgreSQL. */
async function despejoJson(): Promise<string> {
  const conteudo: Record<string, unknown[]> = {};
  for (const tabela of TABELAS_BACKUP) {
    conteudo[tabela] = await query(`SELECT * FROM ${tabela}`);
  }
  return JSON.stringify(conteudo, null, 2);
}

/**
 * Gera a copia de seguranca.
 *
 * O arquivo e sempre entregue para download; a gravacao em disco e apenas
 * uma copia adicional para quem roda o sistema na maquina da instituicao.
 */
export async function criarBackup(): Promise<
  { ok: true; backup: BackupGerado } | { ok: false; erro: string }
> {
  try {
    const marca = carimbo();
    const postgres = (await driverDoBanco()) === "postgres";

    let conteudo: Buffer;
    let arquivo: string;
    let tipo: string;

    if (postgres) {
      conteudo = Buffer.from(await despejoJson(), "utf8");
      arquivo = `vinculo-backup-${marca}.json`;
      tipo = "application/json";
    } else {
      // A API de backup nativa grava uma copia consistente mesmo com escritas
      // concorrentes. O arquivo temporario garante que o destino final possa
      // ser um diretorio somente leitura.
      const temporario = path.join(os.tmpdir(), `vinculo-backup-${marca}.db`);
      await run(`VACUUM INTO '${temporario.replace(/'/g, "''")}'`);
      conteudo = readFileSync(temporario);
      arquivo = `vinculo-backup-${marca}.db`;
      tipo = "application/octet-stream";
    }

    const caminho = gravarLocalmente(arquivo, conteudo);

    await run(
      "INSERT INTO backups (arquivo, tamanho, registrado_em) VALUES (?, ?, ?)",
      arquivo,
      conteudo.length,
      now(),
    );

    return {
      ok: true,
      backup: {
        arquivo,
        tamanho: conteudo.length,
        conteudo: conteudo.toString("base64"),
        tipo,
        caminho,
      },
    };
  } catch (erro) {
    return {
      ok: false,
      erro:
        erro instanceof Error
          ? `Falha ao gerar a copia de seguranca: ${erro.message}`
          : "Falha ao gerar a copia de seguranca.",
    };
  }
}
