import { z } from "zod";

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

export const SEQUENCIAS = {
  condicao: ["deficiencia_intelectual", "deficiencia_multiple", "autismo", "paralisia_cerebral", "deficiencia_auditiva", "deficiencia_visual", "atraso_do_desenvolvimento", "outra"],
  sexo: ["feminino", "masculino", "outro", "nao_informado"],
  vinculo: ["mae", "pai", "responsavel_legal", "avo", "tutor", "outro"],
  situacao: ["ativo", "inativo", "egresso"],
  tipoAtendimento: ["pedagogico", "fonoaudiologico", "psicopedagogico", "fisioterapia", "terapia_ocupacional", "psicologico", "assistencia_social", "outro"],
  statusAtendimento: ["agendado", "realizado", "cancelado", "faltou"],
} as const;

export const rotuloSexo: Record<string, string> = {
  feminino: "Feminino",
  masculino: "Masculino",
  outro: "Outro",
  nao_informado: "Não informado",
};

export const rotuloCondicao: Record<string, string> = {
  deficiencia_intelectual: "Deficiência intelectual",
  deficiencia_multiple: "Deficiência múltipla",
  autismo: "Autismo",
  paralisia_cerebral: "Paralisia cerebral",
  deficiencia_auditiva: "Deficiência auditiva",
  deficiencia_visual: "Deficiência visual",
  atraso_do_desenvolvimento: "Atraso do desenvolvimento",
  outra: "Outra condição",
};

export const rotuloVinculo: Record<string, string> = {
  mae: "Mãe",
  pai: "Pai",
  responsavel_legal: "Responsável legal",
  avo: "Avô/avó",
  tutor: "Tutor",
  outro: "Outro",
};

export const rotuloSituacao: Record<string, string> = {
  ativo: "Ativo",
  inativo: "Inativo",
  egresso: "Egresso",
};

export const rotuloTipoAtendimento: Record<string, string> = {
  pedagogico: "Atendimento pedagógico",
  fonoaudiologico: "Fonoaudiológico",
  psicopedagogico: "Psicopedagógico",
  fisioterapia: "Fisioterapia",
  terapia_ocupacional: "Terapia ocupacional",
  psicologico: "Psicológico",
  assistencia_social: "Assistência social",
  outro: "Outro",
};

export const rotuloStatusAtendimento: Record<string, string> = {
  agendado: "Agendado",
  realizado: "Realizado",
  cancelado: "Cancelado",
  faltou: "Faltou",
};

export const schemaResponsavel = z.object({
  nome: textoObrigatorio,
  cpf: textoOpcional,
  telefone: z.string().trim().min(8, "Informe um telefone válido"),
  email: z.string().trim().email("E-mail inválido").optional().or(z.literal("")),
  vinculo: z.enum(SEQUENCIAS.vinculo).default("responsavel_legal"),
  endereco: textoOpcional,
});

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

export const SEQUENCIAS_FIN = {
  tipoDoacao: ["financeira", "material", "servico"],
  doadorTipo: ["pessoa_fisica", "pessoa_juridica", "anonimo", "campanha", "governo"],
  statusDoacao: ["registrada", "confirmada", "anulada"],
  categoriaDespesa: [
    "material_consumivel",
    "alimentacao",
    "manutencao",
    "transporte",
    "equipamento",
    "evento",
    "capacitacao",
    "servicos",
    "outros",
  ],
  statusDespesa: ["registrada", "paga", "anulada"],
  formaPagamento: ["dinheiro", "pix", "transferencia", "cartao", "cheque", "outro"],
} as const;

export const rotuloTipoDoacao: Record<string, string> = {
  financeira: "Financeira",
  material: "Material",
  servico: "Serviço",
};

export const rotuloDoadorTipo: Record<string, string> = {
  pessoa_fisica: "Pessoa física",
  pessoa_juridica: "Pessoa jurídica",
  anonimo: "Anônimo",
  campanha: "Campanha",
  governo: "Governo",
};

export const rotuloStatusDoacao: Record<string, string> = {
  registrada: "Registrada",
  confirmada: "Confirmada",
  anulada: "Anulada",
};

export const rotuloCategoriaDespesa: Record<string, string> = {
  material_consumivel: "Material de consumo",
  alimentacao: "Alimentação",
  manutencao: "Manutenção",
  transporte: "Transporte",
  equipamento: "Equipamento",
  evento: "Evento",
  capacitacao: "Capacitação",
  servicos: "Serviços",
  outros: "Outros",
};

export const rotuloStatusDespesa: Record<string, string> = {
  registrada: "Registrada",
  paga: "Paga",
  anulada: "Anulada",
};

export const rotuloFormaPagamento: Record<string, string> = {
  dinheiro: "Dinheiro",
  pix: "Pix",
  transferencia: "Transferência",
  cartao: "Cartão",
  cheque: "Cheque",
  outro: "Outro",
};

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

export const SEQUENCIAS_COM = {
  tipoEvento: ["atendimento", "reuniao", "evento", "campanha", "capacitacao", "visita"],
  tipoComunicacao: ["aviso", "lembrete", "convite", "cobranca", "pesquisa", "relatorio"],
  canal: ["whatsapp", "email", "sms", "presencial"],
  statusComunicacao: ["rascunho", "agendado", "enviado"],
  statusDestinatario: ["pendente", "enviado", "lido", "respondido", "falhou"],
} as const;

export const rotuloTipoEvento: Record<string, string> = {
  atendimento: "Atendimento",
  reuniao: "Reunião",
  evento: "Evento",
  campanha: "Campanha",
  capacitacao: "Capacitação",
  visita: "Visita",
};

export const rotuloTipoComunicacao: Record<string, string> = {
  aviso: "Aviso",
  lembrete: "Lembrete",
  convite: "Convite",
  cobranca: "Cobrança",
  pesquisa: "Pesquisa",
  relatorio: "Relatório",
};

export const rotuloCanal: Record<string, string> = {
  whatsapp: "WhatsApp",
  email: "E-mail",
  sms: "SMS",
  presencial: "Presencial",
};

export const rotuloStatusComunicacao: Record<string, string> = {
  rascunho: "Rascunho",
  agendado: "Agendado",
  enviado: "Enviado",
};

export const rotuloStatusDestinatario: Record<string, string> = {
  pendente: "Pendente",
  enviado: "Enviado",
  lido: "Lido",
  respondido: "Respondido",
  falhou: "Falhou",
};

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

export const CHAVES_INDICADOR = [
  "percentual_registros_completos",
  "tempo_medio_busca_minutos",
  "duplicidades_erros",
  "percentual_despesas_doacoes_registradas",
  "tempo_resposta_familias_horas",
  "avisos_enviados",
  "participacao_treinamento",
  "satisfacao_equipe",
] as const;

export type ChaveIndicador = (typeof CHAVES_INDICADOR)[number];

export const ROTULO_INDICADOR: Record<ChaveIndicador, string> = {
  percentual_registros_completos: "Registros completos",
  tempo_medio_busca_minutos: "Tempo médio para localizar uma informação",
  duplicidades_erros: "Duplicidades e erros",
  percentual_despesas_doacoes_registradas: "Despesas e doações registradas",
  tempo_resposta_familias_horas: "Tempo de resposta às famílias",
  avisos_enviados: "Avisos enviados",
  participacao_treinamento: "Participação no treinamento",
  satisfacao_equipe: "Satisfação da equipe",
};

export const UNIDADE_INDICADOR: Record<ChaveIndicador, string> = {
  percentual_registros_completos: "%",
  tempo_medio_busca_minutos: "min",
  duplicidades_erros: "registros",
  percentual_despesas_doacoes_registradas: "%",
  tempo_resposta_familias_horas: "h",
  avisos_enviados: "avisos",
  participacao_treinamento: "%",
  satisfacao_equipe: "1 a 5",
};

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

/** Resultado padronizado das Server Actions. */
export type ResultadoAcao =
  | { ok: true; mensagem?: string }
  | { ok: false; erro: string; campos?: Record<string, string> };

export function erroDeValidacao(erro: z.ZodError): ResultadoAcao {
  const campos: Record<string, string> = {};
  for (const issue of erro.issues) {
    const caminho = issue.path.join(".") || "geral";
    if (!campos[caminho]) campos[caminho] = issue.message;
  }
  return { ok: false, erro: "Verifique os campos destacados.", campos };
}
