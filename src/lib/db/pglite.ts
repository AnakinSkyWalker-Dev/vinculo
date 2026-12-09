import type { PGlite, Transaction } from "@electric-sql/pglite";
import type { ExecutorPostgres, ResultadoBruto } from "./postgres";

/**
 * Executor PostgreSQL sobre o PGlite.
 *
 * O PGlite e um PostgreSQL de verdade compilado para WebAssembly: roda
 * dentro do processo, sem servidor e sem conta na nuvem. E usado **apenas
 * nos testes**, para validar que o SQL do sistema funciona no PostgreSQL
 * (e nao apenas no SQLite) sem depender de uma conta do Neon.
 */

function paraResultado(resultado: {
  rows: unknown[];
  fields?: { name: string; dataTypeID: number }[];
  affectedRows?: number;
}): ResultadoBruto {
  return {
    linhas: resultado.rows ?? [],
    campos: (resultado.fields ?? []).map((campo) => ({
      nome: campo.name,
      tipo: campo.dataTypeID,
    })),
    afetadas: resultado.affectedRows ?? 0,
  };
}

/** Cria o executor sobre uma instancia do PGlite. */
export function criarExecutorPGlite(db: PGlite): ExecutorPostgres {
  return {
    async consultar(comando: string, params: unknown[]): Promise<ResultadoBruto> {
      const resultado = await db.query(comando, params);
      return paraResultado(resultado);
    },

    async lote(instrucoes: { sql: string; params: unknown[] }[]): Promise<ResultadoBruto[]> {
      if (instrucoes.length === 0) return [];
      const resultados: ResultadoBruto[] = [];

      await db.transaction(async (tx: Transaction) => {
        for (const instrucao of instrucoes) {
          const resultado = await tx.query(instrucao.sql, instrucao.params);
          resultados.push(paraResultado(resultado));
        }
      });

      return resultados;
    },

    async executar(comando: string): Promise<void> {
      await db.exec(comando);
    },

    async fechar(): Promise<void> {
      await db.close();
    },
  };
}
