import os from "node:os";
import path from "node:path";

/**
 * Resolucao do caminho do banco de dados.
 *
 * Este modulo e intencionalmente "puro": nao abre arquivo, nao acessa disco e
 * nao depende do modulo de banco. Assim a ordem de preference dos caminhos
 * pode ser testada unitariamente, inclusive o caso que quebrou o deploy na
 * Vercel (caminho configurado em um diretorio somente leitura).
 */

/** De onde veio o caminho escolhido. */
export type OrigemBanco = "configurado" | "data" | "temporario";

/** Um caminho possivel para o banco, com o motivo de estar na lista. */
export interface CandidatoBanco {
  /** Caminho absoluto do arquivo do banco. */
  caminho: string;
  /** Origem do caminho. */
  origem: OrigemBanco;
  /** Verdadeiro quando os dados nao sobrevivem a um novo deploy. */
  efemero: boolean;
  /** Texto curto para logs e mensagens de erro. */
  descricao: string;
}

/** Entradas da resolucao (todas opcionais, com os padroes do ambiente). */
export interface OpcoesResolucao {
  /** Valor de `VINCULO_DB_PATH` (absoluto ou relativo a `cwd`). */
  dbPath?: string | undefined;
  /** Diretorio de trabalho do processo. */
  cwd?: string;
  /** Diretorio temporario do sistema. */
  tmpdir?: string;
  /** Nome do arquivo do banco. */
  nomeArquivo?: string;
}

/**
 * Diz se um caminho esta dentro do diretorio temporario do sistema.
 *
 * Serve para honestidade: um banco em `/tmp` some a cada novo deploy, mesmo
 * que o usuario tenha apontado `VINCULO_DB_PATH` para la. A interface usa
 * isso para avisar que os dados nao persistem.
 */
export function ehCaminhoEphemero(caminho: string, tmpdir: string = os.tmpdir()): boolean {
  const relativo = path.relative(path.resolve(tmpdir), path.resolve(caminho));
  if (relativo === "") return false;
  return !relativo.startsWith("..") && !path.isAbsolute(relativo);
}

/**
 * Monta a lista de caminhos a tentar, em ordem de preferencia.
 *
 * A ordem e a defesa contra ambiente somente leitura:
 *
 * 1. `VINCULO_DB_PATH` — o que o administrador pediu explicitamente;
 * 2. `data/vinculo.db` — o padrao do projeto (maquina da instituicao);
 * 3. `<tmpdir>/vinculo/vinculo.db` — o ultimo recurso, em ambiente efemero.
 *
 * O primeiro caminho que abrir de verdade e usado; os demais so servem
 * como reserva. Nenhum erro isolado derruba o sistema: se o caminho
 * configurado estiver invalido, o sistema continua funcionando em outro
 * lugar e avisa que o armazenamento e efemero.
 */
export function resolverCandidatos(opcoes: OpcoesResolucao = {}): CandidatoBanco[] {
  const cwd = opcoes.cwd ?? process.cwd();
  const tmpdir = opcoes.tmpdir ?? os.tmpdir();
  const nomeArquivo = opcoes.nomeArquivo ?? "vinculo.db";
  const candidatos: CandidatoBanco[] = [];

  const configurado = opcoes.dbPath?.trim();
  if (configurado) {
    // `turbopackIgnore` evita que o Turbopack trate o caminho configurado
    // como raiz do projeto e arraste o repositorio inteiro para o bundle.
    const caminho = path.isAbsolute(configurado)
      ? configurado
      : path.join(/* turbopackIgnore: true */ cwd, configurado);
    candidatos.push({
      caminho,
      origem: "configurado",
      efemero: ehCaminhoEphemero(caminho, tmpdir),
      descricao: `VINCULO_DB_PATH (${caminho})`,
    });
  }

  const dirData = path.join(cwd, "data");
  const caminhoData = path.join(dirData, nomeArquivo);
  candidatos.push({
    caminho: caminhoData,
    origem: "data",
    efemero: ehCaminhoEphemero(caminhoData, tmpdir),
    descricao: `data/ (${dirData})`,
  });

  const dirTemporario = path.join(tmpdir, "vinculo");
  const caminhoTemporario = path.join(dirTemporario, nomeArquivo);
  candidatos.push({
    caminho: caminhoTemporario,
    origem: "temporario",
    efemero: true,
    descricao: `temporario (${dirTemporario})`,
  });

  return candidatos;
}
