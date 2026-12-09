/* -------------------------------------------------------------------------- */
/* Sequencias                                                                  */
/* -------------------------------------------------------------------------- */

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
