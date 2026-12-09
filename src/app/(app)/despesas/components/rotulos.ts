import {
  rotuloCategoriaDespesa,
  rotuloFormaPagamento,
  rotuloStatusDespesa,
} from "@/lib/validacao";

/**
 * Rotulos publicos do modulo.
 *
 * A fonte canonica continua sendo `@/lib/validacao` (contrato, secao 7). Aqui
 * apenas completamos a acentuacao exigida para a interface em PT-BR, sem
 * duplicar o catalogo de rotulos.
 */

export const ROTULO_CATEGORIA: Record<string, string> = {
  ...rotuloCategoriaDespesa,
  alimentacao: "Alimentação",
  manutencao: "Manutenção",
  capacitacao: "Capacitação",
  servicos: "Serviços",
};

export const ROTULO_STATUS_DESPESA: Record<string, string> = {
  ...rotuloStatusDespesa,
};

export const ROTULO_FORMA_PAGAMENTO: Record<string, string> = {
  ...rotuloFormaPagamento,
  transferencia: "Transferência",
  cartao: "Cartão",
};
