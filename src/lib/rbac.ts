/**
 * Matriz de permissoes (RBAC) do Vínculo.
 *
 * Cada papel recebe um conjunto de permissoes no formato `recurso:acao`.
 * A matriz reflete o organograma real da APAE de Manoel Ribas e o principio do
 * relatorio: controle de acesso por funcao, com o minimo necessario para
 * cada equipe executar seu trabalho.
 */

export const PERMISSOES = [
  // Painel e indicadores
  "painel:ver",
  "indicadores:ver",
  "indicadores:gerenciar",

  // Modulo 1 — Registros administrativos
  "atendidos:ver",
  "atendidos:editar",
  "atendidos:excluir",
  "atendimentos:ver",
  "atendimentos:editar",
  "documentos:ver",
  "documentos:editar",

  // Modulo 2 — Doacoes, despesas e estoque
  "doacoes:ver",
  "doacoes:editar",
  "despesas:ver",
  "despesas:editar",
  "estoque:ver",
  "estoque:editar",
  "prestacao_contas:ver",

  // Modulo 3 — Agenda e comunicacao
  "agenda:ver",
  "agenda:editar",
  "comunicacao:ver",
  "comunicacao:editar",
  "comunicacao:enviar",

  // Administracao
  "usuarios:ver",
  "usuarios:editar",
  "backup:gerenciar",
  "auditoria:ver",
  "configuracoes:gerenciar",
] as const;

export type Permissao = (typeof PERMISSOES)[number];

export const PAPEIS = [
  "direcao",
  "secretaria",
  "pedagogico",
  "saude",
  "familia",
  "doador",
] as const;

export type Papel = (typeof PAPEIS)[number];

export const PAPEL_ROTULO: Record<Papel, string> = {
  direcao: "Direção",
  secretaria: "Secretaria",
  pedagogico: "Equipe Pedagógica",
  saude: "Equipe Multiprofissional",
  familia: "Família",
  doador: "Doador",
};

export const PAPEL_DESCRICAO: Record<Papel, string> = {
  direcao: "Acesso integral a todos os módulos, configurações e relatórios.",
  secretaria: "Registros administrativos, agenda, comunicação e doações.",
  pedagogico: "Prontuários de atendimento, agenda e documentação pedagógica.",
  saude: "Atendimentos multiprofissionais e agenda clínica.",
  familia: "Acesso restrito à agenda e aos comunicados da instituição.",
  doador: "Acesso restrito aos comunicados da instituição.",
};

const TODAS = (): Set<Permissao> => new Set(PERMISSOES);

const MATRIZ: Record<Papel, Set<Permissao>> = {
  direcao: TODAS(),

  secretaria: new Set<Permissao>([
    "painel:ver",
    "indicadores:ver",
    "atendidos:ver",
    "atendidos:editar",
    "atendimentos:ver",
    "documentos:ver",
    "documentos:editar",
    "doacoes:ver",
    "doacoes:editar",
    "despesas:ver",
    "despesas:editar",
    "estoque:ver",
    "estoque:editar",
    "prestacao_contas:ver",
    "agenda:ver",
    "agenda:editar",
    "comunicacao:ver",
    "comunicacao:editar",
    "comunicacao:enviar",
    "usuarios:ver",
    "backup:gerenciar",
  ]),

  pedagogico: new Set<Permissao>([
    "painel:ver",
    "atendidos:ver",
    "atendidos:editar",
    "atendimentos:ver",
    "atendimentos:editar",
    "documentos:ver",
    "documentos:editar",
    "agenda:ver",
    "agenda:editar",
    "comunicacao:ver",
    "comunicacao:editar",
    "comunicacao:enviar",
  ]),

  saude: new Set<Permissao>([
    "painel:ver",
    "atendidos:ver",
    "atendimentos:ver",
    "atendimentos:editar",
    "documentos:ver",
    "agenda:ver",
    "agenda:editar",
    "comunicacao:ver",
  ]),

  // Familia e doador nao acessam as listas administrativas (atendidos,
  // atendimentos, doacoes, despesas, estoque): sao dados de terceiros,
  // protegidos pela LGPD, que so a equipe da instituicao pode consultar.
  familia: new Set<Permissao>(["agenda:ver", "comunicacao:ver"]),

  doador: new Set<Permissao>(["comunicacao:ver"]),
};

export function permissoesDoPapel(papel: Papel): Permissao[] {
  return [...MATRIZ[papel]];
}

/**
 * Verifica se o papel pode executar a permissao.
 *
 * A `direcao` e o nivel mais alto do sistema: executa qualquer acao, inclusive
 * permissoes futuras que ainda nao entram no catalogo `PERMISSOES`. Por isso a
 * segunda sobrecarga aceita qualquer texto — uma permissao nova nao exige
 * mexer na matriz. Os demais papeis seguem a matriz fechada.
 */
export function papelPermite(papel: Papel, permissao: Permissao): boolean;
export function papelPermite(papel: Papel, permissao: string): boolean;
export function papelPermite(papel: Papel, permissao: string): boolean {
  if (papel === "direcao") return true;
  return MATRIZ[papel].has(permissao as Permissao);
}

export function ehPapel(papel: string | null | undefined, ...esperados: Papel[]): boolean {
  if (!papel) return false;
  return esperados.includes(papel as Papel);
}
