/**
 * Copia os dados de um banco SQLite local para o PostgreSQL (Neon).
 *
 * Use quando a instituicao ja tem dados no SQLite da maquina (um piloto, uma
 * versao anterior) e decide passar a usar o PostgreSQL hospedado. O esquema do
 * PostgreSQL e criado automaticamente; o script copia as tabelas na ordem das
 * dependencias e reajusta as sequencias de identidade, para que os proximos
 * registros continuem a numeracao sem colidir.
 *
 * A tabela `sessoes` nao e copiada: sao credenciais temporarias, sem valor
 * depois da troca de servidor.
 *
 * Execute com:
 *   pnpm db:migrar                      (usa data/vinculo.db)
 *   pnpm db:migrar caminho/para.db      (usa o arquivo informado)
 *   pnpm db:migrar -- --forcar          (apaga o conteudo do destino antes)
 *
 * O destino e o banco apontado por `DATABASE_URL`. O script le a variavel do
 * ambiente ou dos arquivos `.env.local` / `.env` da raiz do projeto.
 */
import { DatabaseSync } from "node:sqlite";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

/* -------------------------------------------------------------------------- */
/* Ambiente                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Carrega as variaveis de `.env.local` e `.env` (sem sobrescrever o que ja
 * esta definido no ambiente).
 *
 * O Next.js faz isso sozinho na aplicacao, mas um script executado com `tsx`
 * nao tem esse comportamento — sem este passo, a `DATABASE_URL` definida no
 * arquivo local seria ignorada.
 */
function carregarArquivoEnv(): void {
  for (const arquivo of [".env.local", ".env"]) {
    const caminho = path.resolve(process.cwd(), arquivo);
    if (!existsSync(caminho)) continue;

    for (const linha of readFileSync(caminho, "utf8").split(/\r?\n/)) {
      const texto = linha.trim();
      if (!texto || texto.startsWith("#")) continue;

      const separador = texto.indexOf("=");
      if (separador === -1) continue;

      const chave = texto.slice(0, separador).trim();
      let valor = texto.slice(separador + 1).trim();
      if (
        (valor.startsWith('"') && valor.endsWith('"')) ||
        (valor.startsWith("'") && valor.endsWith("'"))
      ) {
        valor = valor.slice(1, -1);
      }

      if (process.env[chave] === undefined) process.env[chave] = valor;
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Main                                                                        */
/* -------------------------------------------------------------------------- */

async function main(): Promise<void> {
  carregarArquivoEnv();

  const destinoUrl = process.env.DATABASE_URL?.trim();
  if (!destinoUrl) {
    console.error(
      "DATABASE_URL nao esta definida.\n" +
        "O destino da migracao e o PostgreSQL (Neon). Defina a variavel no ambiente " +
        "ou em .env.local antes de executar:\n" +
        "  DATABASE_URL=postgresql://usuario:senha@host/banco?sslmode=require",
    );
    process.exitCode = 1;
    return;
  }

  const forcar = process.argv.includes("--forcar");
  const argumento = process.argv.slice(2).find((arg) => !arg.startsWith("--"));
  const caminhoOrigem = path.resolve(
    process.cwd(),
    argumento ?? process.env.VINCULO_DB_PATH ?? "data/vinculo.db",
  );

  if (!existsSync(caminhoOrigem)) {
    console.error(
      `Arquivo SQLite nao encontrado: ${caminhoOrigem}\n` +
        "Informe o caminho do banco de origem como argumento do comando.",
    );
    process.exitCode = 1;
    return;
  }

  // Import dinamico: o modulo do cliente le o ambiente na carga, e o
  // `.env.local` precisa estar pronto antes disso.
  const { BancoSqlite } = await import("../src/lib/db/sqlite");
  const { migrarDados } = await import("../src/lib/db/migracao");
  const cliente = await import("../src/lib/db/client");
  const { limparBanco } = await import("./limpeza");

  const driver = await cliente.driverDoBanco();
  if (driver !== "postgres") {
    console.error(
      "O destino nao e PostgreSQL. Verifique se a DATABASE_URL esta definida " +
        "corretamente antes de executar a migracao.",
    );
    process.exitCode = 1;
    return;
  }

  console.log("Migrando dados do SQLite para o PostgreSQL...");
  console.log(`Origem:  ${caminhoOrigem}`);
  console.log(`Destino: ${destinoUrl.replace(/:[^:@/]*@/, ":***@")}`);
  console.log("");

  if (forcar) {
    console.log("Limpando o destino (--forcar)...");
    await limparBanco();
    console.log("");
  }

  const origem = new BancoSqlite(new DatabaseSync(caminhoOrigem, { readOnly: true }), {
    caminho: caminhoOrigem,
    origem: "data",
    efemero: false,
    descricao: caminhoOrigem,
  });

  const resultado = await migrarDados(origem, await cliente.bancoAtual(), { forcar });
  await origem.fechar();

  console.log("--- Resultado ---");
  for (const [tabela, total] of Object.entries(resultado.tabelas)) {
    console.log(`  ${tabela.padEnd(30)} ${total}`);
  }
  for (const tabela of resultado.ignoradas) {
    console.log(`  ${tabela.padEnd(30)} ignorada (ja havia dados no destino)`);
  }
  console.log("");
  console.log(`Total: ${resultado.total} linha(s) copiada(s).`);

  if (resultado.ignoradas.length > 0) {
    console.log("");
    console.log("Para sobrescrever o que ja existe no destino, rode novamente com `-- --forcar`.");
  }
}

void main().catch((erro: unknown) => {
  console.error(erro instanceof Error ? erro.message : erro);
  process.exitCode = 1;
});
