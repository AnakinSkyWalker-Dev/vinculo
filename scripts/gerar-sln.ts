/**
 * Gera a solution do Visual Studio (APAE.sln) com todos os arquivos do projeto.
 * Executar dentro da raiz do projeto: npx tsx scripts/gerar-sln.ts
 */
import { readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TIPO_SOLUTION_ITEM = "{9A19103F-16F7-4668-BE54-9A1E7A4F7556}";
const TIPO_SOLUTION_FOLDER = "{2150E333-8FDC-42A3-9474-1A3956D46DE8}";

const PASTAS = ["src", "docs", "scripts", "public", "e2e"];
const EXTENSOES = new Set([".ts", ".tsx", ".js", ".mjs", ".css", ".json", ".sql", ".md", ".webmanifest", ".png", ".svg"]);

function listar(dir: string): string[] {
  const saida: string[] = [];
  for (const entrada of readdirSync(dir)) {
    if (entrada === "node_modules" || entrada === ".next" || entrada === "data") continue;
    const completo = path.join(dir, entrada);
    if (statSync(completo).isDirectory()) saida.push(...listar(completo));
    else if (EXTENSOES.has(path.extname(entrada))) saida.push(completo);
  }
  return saida;
}

/** GUID determinístico a partir do caminho, no formato do Visual Studio. */
function guid(caminho: string, indice: number): string {
  let hash = 0;
  for (let i = 0; i < caminho.length; i += 1) hash = (hash * 31 + caminho.charCodeAt(i)) >>> 0;
  const bloco = hash.toString(16).toUpperCase().padStart(8, "0");
  return `{6F1A7C22-0B4E-4F31-9E55-${bloco}${indice.toString(16).toUpperCase().padStart(4, "0")}}`;
}

const RAIZES = ["src", "docs", "scripts", "public", "e2e"];
const arquivos = RAIZES.flatMap((pasta) => listar(path.join(RAIZ, pasta)));

const linhas: string[] = [];
linhas.push("Microsoft Visual Studio Solution File, Format Version 12.00");
linhas.push("# Visual Studio Version 17");
linhas.push("VisualStudioVersion = 17.14.37203.1 d17.14");
linhas.push("MinimumVisualStudioVersion = 10.0.40219.1");
linhas.push(`Project("${TIPO_SOLUTION_FOLDER}") = "Vinculo", "Vinculo", "{6F1A7C22-0B4E-4F31-9E55-1C0A9D310001}"`);
linhas.push("EndProject");

let indice = 1;
const guidPasta = new Map<string, string>();
for (const pasta of RAIZES) {
  const g = guid(pasta, indice++);
  guidPasta.set(pasta, g);
  linhas.push(`Project("${TIPO_SOLUTION_FOLDER}") = "${pasta}", "${pasta}", "${g}"`);
  linhas.push("EndProject");
}

const raizItens = ["package.json", "next.config.ts", "tsconfig.json", ".oxlintrc.json", "postcss.config.mjs", "vitest.config.mts", "playwright.config.ts", "pnpm-workspace.yaml", "pnpm-lock.yaml", ".gitignore", "README.md", "AGENTS.md"];
const projetos: { caminho: string; guid: string }[] = [];

for (const arquivo of raizItens) {
  if (!statSync(path.join(RAIZ, arquivo), { throwIfNoEntry: false })) continue;
  const g = guid(arquivo, indice++);
  projetos.push({ caminho: arquivo, guid: g });
  linhas.push(`Project("${TIPO_SOLUTION_ITEM}") = "${arquivo}", "${arquivo}", "${g}"`);
  linhas.push("EndProject");
}

for (const arquivo of arquivos) {
  const relativo = path.relative(RAIZ, arquivo).replace(/\\/g, "\\");
  const g = guid(relativo, indice++);
  projetos.push({ caminho: relativo, guid: g });
  linhas.push(`Project("${TIPO_SOLUTION_ITEM}") = "${path.basename(relativo)}", "${relativo}", "${g}"`);
  linhas.push("EndProject");
}

linhas.push("Global");
linhas.push("\tGlobalSection(SolutionConfigurationPlatforms) = preSolution");
linhas.push("\t\tDebug|Any CPU = Debug|Any CPU");
linhas.push("\t\tRelease|Any CPU = Release|Any CPU");
linhas.push("\tEndGlobalSection");
linhas.push("\tGlobalSection(ProjectConfigurationPlatforms) = postSolution");
for (const p of projetos) {
  linhas.push(`\t\t${p.guid}.Debug|Any CPU.ActiveCfg = Debug|Any CPU`);
  linhas.push(`\t\t${p.guid}.Debug|Any CPU.Build.0 = Debug|Any CPU`);
  linhas.push(`\t\t${p.guid}.Release|Any CPU.ActiveCfg = Release|Any CPU`);
  linhas.push(`\t\t${p.guid}.Release|Any CPU.Build.0 = Release|Any CPU`);
}
linhas.push("\tEndGlobalSection");
linhas.push("\tGlobalSection(SolutionProperties) = preSolution");
linhas.push("\t\tHideSolutionNode = FALSE");
linhas.push("\tEndGlobalSection");
linhas.push("\tGlobalSection(NestedProjects) = preSolution");
for (const arquivo of arquivos) {
  const relativo = path.relative(RAIZ, arquivo).replace(/\\/g, "\\");
  const pasta = relativo.split("\\")[0];
  const g = guid(relativo, indice + projetos.length + 100);
  const item = projetos.find((p) => p.caminho === relativo);
  if (item && guidPasta.has(pasta)) {
    linhas.push(`\t\t${item.guid} = ${guidPasta.get(pasta)}`);
  }
  void g;
}
linhas.push("\tEndGlobalSection");
linhas.push("\tGlobalSection(ExtensibilityGlobals) = postSolution");
linhas.push("\t\tSolutionGuid = {6F1A7C22-0B4E-4F31-9E55-1C0A9D310000}");
linhas.push("\tEndGlobalSection");
linhas.push("EndGlobal");

writeFileSync(path.join(RAIZ, "APAE.sln"), linhas.join("\n") + "\n", "utf8");
console.log(`APAE.sln gerado com ${projetos.length} itens em ${PASTAS.length} pastas de solucao.`);
