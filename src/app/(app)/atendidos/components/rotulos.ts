import {
  rotuloCondicao,
  rotuloSexo,
  rotuloSituacao,
  rotuloStatusAtendimento,
  rotuloTipoAtendimento,
  rotuloVinculo,
} from "@/lib/validacao";

/**
 * Camada de ortografia aplicada aos rotulos compartilhados do sistema.
 *
 * Os mapas de `@/lib/validacao.ts` sao a fonte unica dos rotulos (contrato,
 * secao 7) e nao podem ser duplicados aqui. Eles, porem, nao possuem
 * acentuacao — requisito do contrato (secao 8). Esta funcao ajusta apenas a
 * grafia das palavras, sem recriar as listas de opcoes.
 */
const CORRECOES: Record<string, string> = {
  deficiencia: "deficiência",
  multiple: "múltipla",
  condicao: "condição",
  nao: "não",
  mae: "mãe",
  avo: "avô",
  fonoaudiologico: "fonoaudiológico",
  pedagogico: "pedagógico",
  psicopedagogico: "psicopedagógico",
  psicologico: "psicológico",
  assistencia: "assistência",
  responsavel: "responsável",
};

export function acentuar(texto: string): string {
  return texto.replace(/[A-Za-zÀ-ÿ]+/g, (palavra) => {
    const correcao = CORRECOES[palavra.toLowerCase()];
    if (!correcao) return palavra;
    return /^[A-ZÀ-Þ]/.test(palavra)
      ? correcao.charAt(0).toUpperCase() + correcao.slice(1)
      : correcao;
  });
}

export function rotuloCondicaoExibido(valor: string): string {
  return acentuar(rotuloCondicao[valor] ?? valor);
}

export function rotuloSexoExibido(valor: string): string {
  return acentuar(rotuloSexo[valor] ?? valor);
}

export function rotuloSituacaoExibido(valor: string): string {
  return acentuar(rotuloSituacao[valor] ?? valor);
}

export function rotuloTipoAtendimentoExibido(valor: string): string {
  return acentuar(rotuloTipoAtendimento[valor] ?? valor);
}

export function rotuloStatusAtendimentoExibido(valor: string): string {
  return acentuar(rotuloStatusAtendimento[valor] ?? valor);
}

export function rotuloVinculoExibido(valor: string): string {
  return acentuar(rotuloVinculo[valor] ?? valor);
}

/** Tipos de entidade aceitos pelo modulo de documentos (schemaDocumento). */
export const ROTULO_ENTIDADE: Record<string, string> = {
  atendido: "Atendido",
  doacao: "Doação",
  despesa: "Despesa",
  geral: "Geral",
};
