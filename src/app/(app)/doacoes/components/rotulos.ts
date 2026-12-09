import {
  rotuloDoadorTipo,
  rotuloFormaPagamento,
  rotuloStatusDoacao,
  rotuloTipoDoacao,
} from "@/lib/validacao";

/**
 * Rotulos Publicos do modulo.
 *
 * A fonte canonica continua sendo `@/lib/validacao` (contrato, secao 7). Aqui
 * apenas completamos a acentuacao exigida para a interface em PT-BR, sem
 * duplicar o catalogo de rotulos.
 */

export const ROTULO_TIPO_DOACAO: Record<string, string> = {
  ...rotuloTipoDoacao,
  servico: "Serviço",
};

export const ROTULO_DOADOR_TIPO: Record<string, string> = {
  ...rotuloDoadorTipo,
  pessoa_fisica: "Pessoa física",
  pessoa_juridica: "Pessoa jurídica",
  anonimo: "Anônimo",
};

export const ROTULO_STATUS_DOACAO: Record<string, string> = {
  ...rotuloStatusDoacao,
};

export const ROTULO_FORMA_PAGAMENTO: Record<string, string> = {
  ...rotuloFormaPagamento,
  transferencia: "Transferência",
  cartao: "Cartão",
};
