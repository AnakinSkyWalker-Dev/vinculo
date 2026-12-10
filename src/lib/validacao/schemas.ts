import { z } from "zod";
import { CHAVES_INDICADOR, SEQUENCIAS, SEQUENCIAS_COM, SEQUENCIAS_FIN } from "./sequencias";

/* -------------------------------------------------------------------------- */
/* Utilidades                                                                  */
/* -------------------------------------------------------------------------- */

export const textoObrigatorio = z
  .string()
  .trim()
  .min(2, "Informe ao menos 2 caracteres")
  .max(200, "Valor muito longo");

export const textoOpcional = z.string().trim().max(2000, "Valor muito longo").optional().or(z.literal(""));

export const dataISO = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use o formato AAAA-MM-DD");

export const dataISOOpcional = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use o formato AAAA-MM-DD")
  .optional()
  .or(z.literal(""));

export const horaOpcional = z
  .string()
  .regex(/^\d{2}:\d{2}$/, "Use o formato HH:MM")
  .optional()
  .or(z.literal(""));

export const telefoneBR = z
  .string()
  .trim()
  .regex(/^(\(?\d{2}\)?\s?)?9?\d{4}[-\s]?\d{4}$/, "Telefone inválido. Use (43) 99999-9999")
  .optional()
  .or(z.literal(""));

export const valorMonetario = z.coerce
  .number({ message: "Informe um valor numérico" })
  .min(0, "O valor não pode ser negativo")
  .max(10_000_000, "Valor acima do limite");

/* -------------------------------------------------------------------------- */
/* Módulo 1 — Registros administrativos                                        */
/* -------------------------------------------------------------------------- */

export const schemaAtendido = z.object({
  nome: textoObrigatorio,
  data_nascimento: dataISOOpcional,
  sexo: z.enum(SEQUENCIAS.sexo).default("nao_informado"),
  condicao: z.enum(SEQUENCIAS.condicao).default("outra"),
  cid: textoOpcional,
  endereco: textoOpcional,
  bairro: textoOpcional,
  telefone: telefoneBR,
  email: z.string().trim().email("E-mail inválido").optional().or(z.literal("")),
  responsavel_id: z.coerce.number().int().positive().optional().nullable(),
  situacao: z.enum(SEQUENCIAS.situacao).default("ativo"),
  observacoes: textoOpcional,
  consentimento_imagem: z.coerce.boolean().default(false),
  consentimento_lgpd: z.coerce.boolean().default(false),
});

export const schemaAtendimento = z.object({
  atendido_id: z.coerce.number().int().positive({ message: "Selecione o atendido" }),
  tipo: z.enum(SEQUENCIAS.tipoAtendimento),
  data: dataISO,
  hora_inicio: horaOpcional,
  hora_fim: horaOpcional,
  local: textoOpcional,
  status: z.enum(SEQUENCIAS.statusAtendimento).default("agendado"),
  descricao: textoOpcional,
  observacoes: textoOpcional,
});

export const schemaDocumento = z.object({
  entidade_tipo: z.enum(["atendido", "doacao", "despesa", "geral"]),
  entidade_id: z.coerce.number().int().positive().optional().nullable(),
  titulo: textoObrigatorio,
  tipo: textoOpcional,
  descricao: textoOpcional,
  arquivo_url: textoOpcional,
});

/* -------------------------------------------------------------------------- */
/* Módulo 2 — Doações, despesas e estoque                                       */
/* -------------------------------------------------------------------------- */

export const schemaDoacao = z.object({
  tipo: z.enum(SEQUENCIAS_FIN.tipoDoacao),
  doador_nome: textoObrigatorio,
  doador_tipo: z.enum(SEQUENCIAS_FIN.doadorTipo).default("pessoa_fisica"),
  documento: textoOpcional,
  contato: textoOpcional,
  valor: valorMonetario.default(0),
  descricao: textoOpcional,
  data: dataISO,
  forma: z.enum(SEQUENCIAS_FIN.formaPagamento).optional().or(z.literal("")),
  status: z.enum(SEQUENCIAS_FIN.statusDoacao).default("registrada"),
});

export const schemaDespesa = z.object({
  descricao: textoObrigatorio,
  categoria: z.enum(SEQUENCIAS_FIN.categoriaDespesa),
  valor: valorMonetario,
  data: dataISO,
  forma_pagamento: z.enum(SEQUENCIAS_FIN.formaPagamento).optional().or(z.literal("")),
  fornecedor: textoOpcional,
  documento: textoOpcional,
  status: z.enum(SEQUENCIAS_FIN.statusDespesa).default("registrada"),
});

export const schemaItemEstoque = z.object({
  nome: textoObrigatorio,
  categoria: textoObrigatorio,
  unidade: z.string().trim().min(1, "Informe a unidade").max(12).default("un"),
  quantidade_minima: z.coerce.number().min(0).default(0),
});

export const schemaMovimentoEstoque = z.object({
  item_id: z.coerce.number().int().positive({ message: "Selecione o item" }),
  tipo: z.enum(["entrada", "saida"]),
  quantidade: z.coerce.number().positive("A quantidade deve ser maior que zero"),
  data: dataISO,
  origem: textoOpcional,
  observacao: textoOpcional,
  doacao_id: z.coerce.number().int().positive().optional().nullable(),
  despesa_id: z.coerce.number().int().positive().optional().nullable(),
});

/* -------------------------------------------------------------------------- */
/* Módulo 3 — Agenda e comunicação                                              */
/* -------------------------------------------------------------------------- */

export const schemaEvento = z.object({
  titulo: textoObrigatorio,
  descricao: textoOpcional,
  tipo: z.enum(SEQUENCIAS_COM.tipoEvento).default("evento"),
  data: dataISO,
  hora_inicio: horaOpcional,
  hora_fim: horaOpcional,
  local: textoOpcional,
  atendido_id: z.coerce.number().int().positive().optional().nullable(),
});

export const schemaComunicacao = z.object({
  titulo: textoObrigatorio,
  corpo: z.string().trim().min(5, "Escreva a mensagem").max(4000),
  canal: z.enum(SEQUENCIAS_COM.canal).default("whatsapp"),
  tipo: z.enum(SEQUENCIAS_COM.tipoComunicacao).default("aviso"),
  status: z.enum(SEQUENCIAS_COM.statusComunicacao).default("rascunho"),
  data_envio: dataISOOpcional,
  responsavel_ids: z.array(z.coerce.number().int().positive()).default([]),
});

export const schemaTemplate = z.object({
  titulo: textoObrigatorio,
  canal: z.enum(SEQUENCIAS_COM.canal).default("whatsapp"),
  conteudo: z.string().trim().min(5, "Escreva o conteúdo").max(4000),
  categoria: textoOpcional,
});

/* -------------------------------------------------------------------------- */
/* Indicadores e configurações                                                  */
/* -------------------------------------------------------------------------- */

export const schemaIndicador = z.object({
  chave: z.enum(CHAVES_INDICADOR),
  valor: z.coerce.number(),
  periodo: textoOpcional,
});

export const schemaAvaliacao = z.object({
  escala: z.coerce.number().int().min(1).max(5),
  comentario: textoOpcional,
});

export const schemaUsuario = z.object({
  nome: textoObrigatorio,
  email: z.string().trim().email("E-mail inválido"),
  papel: z.enum(["direcao", "secretaria", "pedagogico", "saude", "familia", "doador"]),
  telefone: telefoneBR,
  senha: z.string().min(6, "A senha deve ter ao menos 6 caracteres").max(200),
  ativo: z.coerce.boolean().default(true),
});

/**
 * Arquivo que o navegador deve baixar.
 *
 * Usado pela copia de seguranca: o arquivo e entregue ao cliente em base64,
 * porque em ambiente hospedado nao ha disco para gravá-lo.
 */
export interface DownloadAcao {
  /** Nome sugerido do arquivo. */
  nome: string;
  /** Tipo do arquivo (MIME). */
  tipo: string;
  /** Conteudo do arquivo em base64. */
  conteudo: string;
}

/** Resultado padronizado das Server Actions. */
export type ResultadoAcao =
  | { ok: true; mensagem?: string; download?: DownloadAcao }
  | { ok: false; erro: string; campos?: Record<string, string> };

export function erroDeValidacao(erro: z.ZodError): ResultadoAcao {
  const campos: Record<string, string> = {};
  for (const issue of erro.issues) {
    const caminho = issue.path.join(".") || "geral";
    if (!campos[caminho]) campos[caminho] = issue.message;
  }
  return { ok: false, erro: "Verifique os campos destacados.", campos };
}
