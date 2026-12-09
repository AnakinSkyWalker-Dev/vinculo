import { neon } from "@neondatabase/serverless";
import { dividirComandos, type ExecutorPostgres, type ResultadoBruto } from "./postgres";

/**
 * Executor PostgreSQL sobre o Neon (API HTTP).
 *
 * Por que HTTP e nao WebSocket: a Vercel executa o servidor em funcoes
 * serverless, sem conexao persistente. A API HTTP nao precisa de socket
 * aberto, funciona em qualquer ambiente Node e nao ocupa conexao do banco
 * entre requisicoes.
 *
 * Uma transacao e enviada como um **lote**: um unico comando HTTP com
 * varios comandos, que o Neon executa dentro de uma transacao. E o que
 * garante a atomicidade das operacoes do sistema (por exemplo, desativar
 * uma conta e apagar as sessoes abertas dela).
 */

interface ResultadoNeon {
  rows: unknown[];
  fields?: { name: string; dataTypeID: number }[];
  rowCount?: number | null;
}

function paraResultado(resultado: ResultadoNeon): ResultadoBruto {
  return {
    linhas: resultado.rows ?? [],
    campos: (resultado.fields ?? []).map((campo) => ({
      nome: campo.name,
      tipo: campo.dataTypeID,
    })),
    afetadas: resultado.rowCount ?? 0,
  };
}

/** Cria o executor que fala com o Neon. */
export function criarExecutorNeon(connectionString: string): ExecutorPostgres {
  const sql = neon(connectionString);

  return {
    async consultar(comando: string, params: unknown[]): Promise<ResultadoBruto> {
      const resultado = await sql.query(comando, params, { fullResults: true });
      return paraResultado(resultado);
    },

    async lote(instrucoes: { sql: string; params: unknown[] }[]): Promise<ResultadoBruto[]> {
      if (instrucoes.length === 0) return [];
      const consultas = instrucoes.map((instrucao) =>
        sql.query(instrucao.sql, instrucao.params),
      );
      const resultados = await sql.transaction(consultas, { fullResults: true });
      return resultados.map((resultado) => paraResultado(resultado));
    },

    async executar(comando: string): Promise<void> {
      // O protocolo parametrizado aceita um comando por vez: o DDL e dividido
      // e enviado como um lote.
      const instrucoes = dividirComandos(comando).map((sqlTexto) => ({
        sql: sqlTexto,
        params: [],
      }));
      if (instrucoes.length === 0) return;
      await this.lote(instrucoes);
    },

    async fechar(): Promise<void> {
      // A API HTTP nao mantem conexao aberta: nada a fechar.
    },
  };
}
